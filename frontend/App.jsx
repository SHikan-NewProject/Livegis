import { useEffect, useState, useRef } from 'react'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

function App() {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const [points, setPoints] = useState([])
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')

  // 初始化地图
  useEffect(() => {
    if (!mapInstance.current) {
      mapInstance.current = L.map(mapRef.current).setView([39.9042, 116.4074], 10)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapInstance.current)
    }
    loadPoints()
  }, [])

  // 加载后端点位
  const loadPoints = async () => {
    const res = await fetch('http://127.0.0.1:8000/points')
    const json = await res.json()
    setPoints(json.points)
    // 清除旧marker
    mapInstance.current.eachLayer(layer=>{
      if(layer instanceof L.Marker) mapInstance.current.removeLayer(layer)
    })
    // 渲染标记
    json.points.forEach(p=>{
      L.marker([p.lat, p.lng])
        .addTo(mapInstance.current)
        .bindPopup(`<b>${p.name}</b><br/>${p.desc || ''}`)
    })
  }

  // 点击地图新增点位
  useEffect(()=>{
    const map = mapInstance.current
    const clickHandle = async (e)=>{
      if(!name) return alert("请先填写名称！")
      const {lat,lng} = e.latlng
      await fetch('http://127.0.0.1:8000/points',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name, lng, lat, desc})
      })
      setName('')
      setDesc('')
      loadPoints()
    }
    map.on('click', clickHandle)
    return ()=>map.off('click', clickHandle)
  },[name,desc])

  return (
    <div style={{padding:16}}>
      <h2>LiveGIS 地图</h2>
      <div style={{marginBottom:12,display:'flex',gap:8}}>
        <input placeholder="点位名称" value={name} onChange={e=>setName(e.target.value)}/>
        <input placeholder="描述" value={desc} onChange={e=>setDesc(e.target.value)}/>
      </div>
      <div ref={mapRef} style={{width:'100%',height:'500px'}}></div>
    </div>
  )
}

export default App

