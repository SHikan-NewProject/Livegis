from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from pydantic import BaseModel

# SQLite 文件数据库，不需要Docker
DATABASE_URL = "sqlite:///./livegis.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

app = FastAPI(title="LiveGIS API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PointCreate(BaseModel):
    name: str
    lng: float
    lat: float
    desc: str | None = None

@app.on_event("startup")
def init_table():
    with engine.connect() as conn:
        conn.execute(text("""
        CREATE TABLE IF NOT EXISTS gis_point (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR(100),
            lng FLOAT,
            lat FLOAT,
            desc TEXT
        )
        """))
        conn.commit()

@app.get("/points")
def get_points():
    db = SessionLocal()
    res = db.execute(text("SELECT id,name,lng,lat,desc FROM gis_point"))
    rows = res.fetchall()
    data = [{"id":r[0],"name":r[1],"lng":r[2],"lat":r[3],"desc":r[4]} for r in rows]
    db.close()
    return {"points": data}

@app.post("/points")
def add_point(p: PointCreate):
    db = SessionLocal()
    stmt = text("INSERT INTO gis_point(name,lng,lat,desc) VALUES (:n,:lng,:lat,:d)")
    db.execute(stmt, {"n":p.name,"lng":p.lng,"lat":p.lat,"d":p.desc})
    db.commit()
    rid = db.execute(text("SELECT MAX(id) FROM gis_point")).scalar()
    db.close()
    return {"ok":True, "id":rid}

