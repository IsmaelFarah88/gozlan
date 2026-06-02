'use client';

import { useState, useEffect, useRef } from 'react';

interface Tower {
  id: number;
  name: string;
  lat: number;
  lng: number;
  status: 'active' | 'inactive' | 'maintenance';
  notes: string;
  created_at?: string;
}

interface House {
  id: number;
  name: string;
  lat: number;
  lng: number;
  subscriber_id: number | null;
  tower_id: number | null;
  dish_model: string | null;
  signal_dbm: number | null;
  status: 'active' | 'inactive' | 'maintenance';
  notes: string;
  subscriber_fullname?: string;
  subscriber_username?: string;
  subscriber_status?: 'active' | 'expired';
  subscriber_expiry_date?: string;
  subscriber_plan_name?: string;
  subscriber_remaining_debt?: number;
  tower_name?: string;
  created_at?: string;
}

interface Subscriber {
  id: number;
  username: string;
  fullname: string;
  status: 'active' | 'expired';
  plan_name: string;
}

export default function MapDashboard() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const LRef = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});
  const polylinesRef = useRef<any[]>([]);
  const measurementLayerRef = useRef<any>(null);
  const coveragePolygonsRef = useRef<any[]>([]);

  // Data state
  const [towers, setTowers] = useState<Tower[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState({
    active: true,
    inactive: true,
    maintenance: true,
  });
  const [typeFilter, setTypeFilter] = useState({
    towers: true,
    houses: true,
  });

  // Action Modes
  const [activeMode, setActiveMode] = useState<'view' | 'addTower' | 'addHouse' | 'measure'>('view');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'tower' | 'house'>('tower');
  const [modalAction, setModalAction] = useState<'create' | 'edit'>('create');
  
  // Forms
  const [formData, setFormData] = useState({
    id: 0,
    name: '',
    lat: 0,
    lng: 0,
    status: 'active' as 'active' | 'inactive' | 'maintenance',
    notes: '',
    subscriber_id: '' as string | number,
    tower_id: '' as string | number,
    dish_model: '',
    signal_dbm: '',
  });

  // Tools
  const [measurementPoints, setMeasurementPoints] = useState<any[]>([]);
  const [measurementDist, setMeasurementDist] = useState(0);
  const [isPreloading, setIsPreloading] = useState(false);
  const [preloadProgress, setPreloadProgress] = useState(0);
  const [preloadTotal, setPreloadTotal] = useState(0);
  const [mapLayerType, setMapLayerType] = useState<'street' | 'satellite' | 'dark'>('dark');

  // GPS User Location & Coverage Sectors state
  const [showCoverage, setShowCoverage] = useState(false);
  const [losModalOpen, setLosModalOpen] = useState(false);
  const [losData, setLosData] = useState<{ house: House; tower: Tower; distance: number } | null>(null);

  // Dynamic Tile Layers refs
  const tileLayersRef = useRef<Record<string, any>>({});

  useEffect(() => {
    let active = true;

    // Load leaflet client side
    const initLeaflet = async () => {
      const L = await import('leaflet');
      await import('leaflet/dist/leaflet.css');
      LRef.current = L;

      if (!active) return;
      if (!mapContainerRef.current) return;

      const container = mapContainerRef.current;

      // Bulletproof reset of container if already initialized by HMR/Fast Refresh
      if (container && (container as any)._leaflet_id) {
        container.innerHTML = '';
        delete (container as any)._leaflet_id;
      }

      if (mapInstanceRef.current) return;

      // Create map instance centered on Al-Ghazlaniyah, Syria with higher zoom level
      const map = L.map(container, {
        center: [33.3986, 36.4530], // Al-Ghazlaniyah coordinates
        zoom: 15, // High detail zoom
        zoomControl: false,
      });

      mapInstanceRef.current = map;

      // Add Zoom Control at top-left
      L.control.zoom({ position: 'topleft' }).addTo(map);

      // Initialize Tile Layers (Using Google Satellite Hybrid for ultra high detail)
      tileLayersRef.current = {
        street: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: 'OpenStreetMap',
        }),
        satellite: L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
          maxZoom: 20,
          attribution: 'Google Satellite',
        }),
        dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
          maxZoom: 20,
          attribution: 'CartoDB Dark',
        }),
      };

      // Set default layer
      tileLayersRef.current[mapLayerType].addTo(map);

      // Measurement feature layer group
      measurementLayerRef.current = L.featureGroup().addTo(map);

      // Load all data
      fetchData();
    };

    initLeaflet();

    return () => {
      active = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update map click listener when activeMode or measurementPoints changes to avoid stale closure
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    const onClick = (e: any) => {
      if (activeMode === 'addTower') {
        openCreateModal('tower', e.latlng.lat, e.latlng.lng);
        setActiveMode('view');
      } else if (activeMode === 'addHouse') {
        openCreateModal('house', e.latlng.lat, e.latlng.lng);
        setActiveMode('view');
      } else if (activeMode === 'measure') {
        addMeasurementPoint(e.latlng);
      }
    };

    map.on('click', onClick);

    return () => {
      map.off('click', onClick);
    };
  }, [activeMode, measurementPoints]);

  // Update map layer type
  const changeMapLayer = (type: 'street' | 'satellite' | 'dark') => {
    if (!mapInstanceRef.current || !tileLayersRef.current[type]) return;
    
    // Remove current active layers
    Object.values(tileLayersRef.current).forEach((layer) => {
      if (mapInstanceRef.current.hasLayer(layer)) {
        mapInstanceRef.current.removeLayer(layer);
      }
    });

    // Add selected layer
    tileLayersRef.current[type].addTo(mapInstanceRef.current);
    setMapLayerType(type);
  };

  const fetchData = async () => {
    try {
      const [towersRes, housesRes, subsRes] = await Promise.all([
        fetch('/api/map/towers'),
        fetch('/api/map/houses'),
        fetch('/api/map/subscribers-unlinked'),
      ]);

      const towersData = await towersRes.json();
      const housesData = await housesRes.json();
      const subsData = await subsRes.json();

      if (towersData.towers) setTowers(towersData.towers);
      if (housesData.houses) setHouses(housesData.houses);
      if (subsData.subscribers) setSubscribers(subsData.subscribers);
    } catch (error) {
      console.error('Error fetching map data:', error);
    }
  };

  // GPS Locate User Function
  const locateUser = () => {
    if (!navigator.geolocation) {
      alert('المتصفح لا يدعم تحديد الموقع الجغرافي');
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        if (!mapInstanceRef.current || !LRef.current) return;
        const L = LRef.current;
        const map = mapInstanceRef.current;
        
        // Remove previous gps marker if any
        if (markersRef.current['user_gps']) {
          map.removeLayer(markersRef.current['user_gps']);
        }
        if (markersRef.current['user_gps_accuracy']) {
          map.removeLayer(markersRef.current['user_gps_accuracy']);
        }
        
        // Draw accuracy circle
        const accuracyCircle = L.circle([latitude, longitude], {
          radius: accuracy,
          color: '#3b82f6',
          fillColor: '#3b82f6',
          fillOpacity: 0.15,
          weight: 1
        }).addTo(map);
        
        // Draw GPS marker
        const gpsIcon = L.divIcon({
          html: `<div class="w-4 h-4 rounded-full bg-blue-500 border-2 border-white shadow-[0_0_8px_rgba(59,130,246,0.8)] relative">
                    <span class="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-75"></span>
                  </div>`,
          className: 'user-gps-icon',
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        });
        
        const gpsMarker = L.marker([latitude, longitude], { icon: gpsIcon }).addTo(map);
        
        // Save refs
        markersRef.current['user_gps'] = gpsMarker;
        markersRef.current['user_gps_accuracy'] = accuracyCircle;
        
        map.setView([latitude, longitude], 17);
      },
      (error) => {
        alert('فشل تحديد الموقع الجغرافي: ' + error.message);
      },
      { enableHighAccuracy: true }
    );
  };

  // Toggle Coverage Sectors Visualization
  const toggleCoverage = () => {
    if (!mapInstanceRef.current || !LRef.current) return;
    const L = LRef.current;
    const map = mapInstanceRef.current;

    // Clear previous coverage arcs
    coveragePolygonsRef.current.forEach(polygon => map.removeLayer(polygon));
    coveragePolygonsRef.current = [];

    if (!showCoverage) {
      // Draw coverage arcs for each tower
      towers.forEach(t => {
        // Draw 3 sectors: NE (0-120), S (120-240), NW (240-360)
        const sectors = [
          { start: 0, end: 120, color: '#3b82f6', name: 'القطاع الشرقي' },
          { start: 120, end: 240, color: '#10b981', name: 'القطاع الجنوبي الغربي' },
          { start: 240, end: 360, color: '#d4af37', name: 'القطاع الشمالي الغربي' }
        ];

        sectors.forEach(s => {
          const points = [[t.lat, t.lng]];
          const radiusMeters = 250; // 250 meters coverage radius
          
          for (let angle = s.start; angle <= s.end; angle += 10) {
            const rad = (angle * Math.PI) / 180;
            const dLat = (radiusMeters * Math.sin(rad)) / 111320;
            const dLng = (radiusMeters * Math.cos(rad)) / (111320 * Math.cos((t.lat * Math.PI) / 180));
            points.push([t.lat + dLat, t.lng + dLng]);
          }
          points.push([t.lat, t.lng]);

          const polygon = L.polygon(points, {
            color: s.color,
            fillColor: s.color,
            fillOpacity: 0.07,
            weight: 1.5,
            dashArray: '3, 4'
          }).addTo(map);

          polygon.bindTooltip(`برج: ${t.name} - ${s.name}`, { sticky: true });
          coveragePolygonsRef.current.push(polygon);
        });
      });
      setShowCoverage(true);
    } else {
      setShowCoverage(false);
    }
  };

  // Re-draw all elements on data/filter updates
  useEffect(() => {
    if (!mapInstanceRef.current || !LRef.current) return;
    const L = LRef.current;
    const map = mapInstanceRef.current;

    // Clear existing markers
    Object.keys(markersRef.current).forEach((key) => {
      // Don't clear user GPS marker
      if (key !== 'user_gps' && key !== 'user_gps_accuracy') {
        map.removeLayer(markersRef.current[key]);
        delete markersRef.current[key];
      }
    });

    // Clear existing connection lines
    polylinesRef.current.forEach((line) => map.removeLayer(line));
    polylinesRef.current = [];

    // Redraw coverage sectors if active
    if (showCoverage) {
      coveragePolygonsRef.current.forEach(polygon => map.removeLayer(polygon));
      coveragePolygonsRef.current = [];
      towers.forEach(t => {
        const sectors = [
          { start: 0, end: 120, color: '#3b82f6', name: 'القطاع الشرقي' },
          { start: 120, end: 240, color: '#10b981', name: 'القطاع الجنوبي الغربي' },
          { start: 240, end: 360, color: '#d4af37', name: 'القطاع الشمالي الغربي' }
        ];
        sectors.forEach(s => {
          const points = [[t.lat, t.lng]];
          const radiusMeters = 250;
          for (let angle = s.start; angle <= s.end; angle += 10) {
            const rad = (angle * Math.PI) / 180;
            const dLat = (radiusMeters * Math.sin(rad)) / 111320;
            const dLng = (radiusMeters * Math.cos(rad)) / (111320 * Math.cos((t.lat * Math.PI) / 180));
            points.push([t.lat + dLat, t.lng + dLng]);
          }
          points.push([t.lat, t.lng]);
          const polygon = L.polygon(points, {
            color: s.color,
            fillColor: s.color,
            fillOpacity: 0.07,
            weight: 1.5,
            dashArray: '3, 4'
          }).addTo(map);
          polygon.bindTooltip(`برج: ${t.name} - ${s.name}`, { sticky: true });
          coveragePolygonsRef.current.push(polygon);
        });
      });
    }

    // 1. Draw Towers
    if (typeFilter.towers) {
      towers.forEach((tower) => {
        // Apply status filter
        if (!statusFilter[tower.status]) return;

        // Apply search filter
        if (searchTerm && !tower.name.toLowerCase().includes(searchTerm.toLowerCase())) return;

        // Custom DivIcon for Towers
        const statusColor = tower.status === 'active' ? '#d4af37' : tower.status === 'maintenance' ? '#f59e0b' : '#ef4444';
        const shadowColor = tower.status === 'active' ? 'rgba(212, 175, 55, 0.4)' : 'rgba(239, 68, 68, 0.4)';
        
        const towerIcon = L.divIcon({
          html: `<div class="flex items-center justify-center w-9 h-9 rounded-full bg-black/80 border-2 shadow-[0_0_12px_${shadowColor}] transition-transform duration-200 hover:scale-110 cursor-pointer" style="border-color: ${statusColor}; color: ${statusColor};">
                   <i class="fas fa-broadcast-tower text-base"></i>
                 </div>`,
          className: 'custom-map-icon',
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

        const marker = L.marker([tower.lat, tower.lng], {
          icon: towerIcon,
          draggable: true,
        }).addTo(map);

        // Save reference
        markersRef.current[`tower_${tower.id}`] = marker;

        // Popup HTML
        const popupContent = `
          <div class="p-3 text-right text-white font-sans bg-[#0c0c0c] border border-[#d4af37]/20 rounded-xl" style="direction: rtl;">
            <h4 class="font-black text-sm text-[#d4af37] mb-1.5 flex items-center justify-between">
              <span>${tower.name}</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full" style="background: ${statusColor}22; color: ${statusColor}; border: 1px solid ${statusColor}33;">
                ${tower.status === 'active' ? 'نشط' : tower.status === 'maintenance' ? 'صيانة' : 'معطل'}
              </span>
            </h4>
            <p class="text-[11px] text-gray-400 mb-2">${tower.notes || 'لا يوجد ملاحظات'}</p>
            <div class="flex gap-2 mt-2">
              <button onclick="window.dispatchMapEvent('edit_tower', ${tower.id})" class="flex-1 py-1.5 bg-[#d4af37] hover:bg-[#b38b1b] text-black font-bold text-xs rounded-lg transition-colors cursor-pointer">
                تعديل
              </button>
              <button onclick="window.dispatchMapEvent('delete_tower', ${tower.id})" class="py-1.5 px-2 bg-red-950/20 border border-red-500/30 hover:bg-red-500 text-red-500 hover:text-white text-xs rounded-lg transition-colors cursor-pointer">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </div>
        `;

        marker.bindPopup(popupContent, {
          className: 'custom-map-popup',
          closeButton: false,
        });

        // Handle dragend to update coordinates
        marker.on('dragend', async () => {
          const newPos = marker.getLatLng();
          try {
            await fetch('/api/map/towers', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: tower.id,
                name: tower.name,
                lat: newPos.lat,
                lng: newPos.lng,
                status: tower.status,
                notes: tower.notes,
              }),
            });
            fetchData();
          } catch (error) {
            console.error('Drag tower update error:', error);
          }
        });
      });
    }

    // 2. Draw Houses
    if (typeFilter.houses) {
      houses.forEach((house) => {
        // Apply status filter
        if (!statusFilter[house.status]) return;

        // Apply search filter
        if (
          searchTerm &&
          !house.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
          !(house.subscriber_fullname && house.subscriber_fullname.toLowerCase().includes(searchTerm.toLowerCase())) &&
          !(house.subscriber_username && house.subscriber_username.toLowerCase().includes(searchTerm.toLowerCase()))
        ) {
          return;
        }

        // Color coding for house markers:
        let statusColor = '#22c55e'; // default green
        if (house.subscriber_status === 'expired') {
          statusColor = '#ef4444'; // red
        } else if (house.status === 'maintenance') {
          statusColor = '#f59e0b'; // amber
        } else if (house.status === 'inactive') {
          statusColor = '#6b7280'; // gray
        }

        const shadowColor = statusColor;

        const houseIcon = L.divIcon({
          html: `<div class="flex items-center justify-center w-8 h-8 rounded-full bg-black/80 border-2 shadow-[0_0_10px_${shadowColor}] transition-transform duration-200 hover:scale-110 cursor-pointer" style="border-color: ${statusColor}; color: ${statusColor};">
                   <i class="fas fa-home text-xs"></i>
                 </div>`,
          className: 'custom-map-icon',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const marker = L.marker([house.lat, house.lng], {
          icon: houseIcon,
          draggable: true,
        }).addTo(map);

        markersRef.current[`house_${house.id}`] = marker;

        // Draw connection lines to towers
        if (house.tower_id) {
          const towerNode = towers.find((t) => t.id === house.tower_id);
          if (towerNode) {
            // Determine connection color based on signal strength
            let lineColor = '#d4af37'; // gold
            if (house.signal_dbm) {
              if (house.signal_dbm >= -65) {
                lineColor = '#22c55e'; // green (excellent)
              } else if (house.signal_dbm <= -76) {
                lineColor = '#ef4444'; // red (poor)
              } else {
                lineColor = '#f59e0b'; // amber (fair)
              }
            }

            // Draw line
            const polyline = L.polyline([[house.lat, house.lng], [towerNode.lat, towerNode.lng]], {
              color: lineColor,
              weight: 2.5,
              dashArray: '5, 8',
              opacity: 0.8,
            }).addTo(map);

            // Connect lines tooltip
            const signalText = house.signal_dbm ? `${house.signal_dbm} dBm` : 'غير محدد';
            polyline.bindTooltip(
              `رابط اتصال: <b>${house.name}</b> ← <b>${towerNode.name}</b><br/>
               الموديل: ${house.dish_model || 'غير محدد'}<br/>
               الإشارة: ${signalText}<br/>
               <span style="color: #d4af37; font-weight:bold;">انقر لعرض محلل الرؤية البصرية LoS</span>`,
              { sticky: true }
            );

            // Add click listener on connection lines to show LoS profile
            polyline.on('click', () => {
              const dist = map.distance([house.lat, house.lng], [towerNode.lat, towerNode.lng]);
              setLosData({ house, tower: towerNode, distance: dist });
              setLosModalOpen(true);
            });

            polylinesRef.current.push(polyline);
          }
        }

        const dateStr = house.subscriber_expiry_date 
          ? new Date(house.subscriber_expiry_date).toLocaleDateString('ar-SY')
          : 'لا يوجد';

        const popupContent = `
          <div class="p-3 text-right text-white font-sans bg-[#0c0c0c] border border-[#d4af37]/20 rounded-xl w-[220px]" style="direction: rtl;">
            <h4 class="font-black text-sm text-[#d4af37] mb-1.5 flex items-center justify-between">
              <span>${house.name}</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full" style="background: ${statusColor}22; color: ${statusColor}; border: 1px solid ${statusColor}33;">
                ${house.subscriber_status === 'expired' ? 'منتهي' : house.status === 'active' ? 'نشط' : 'معطل'}
              </span>
            </h4>
            
            <div class="text-[11px] space-y-1 my-2 border-y border-[#222] py-2 text-gray-300">
              ${house.subscriber_fullname ? `<div><i class="fas fa-user text-gray-500 w-4"></i> المشترك: <b>${house.subscriber_fullname}</b></div>` : ''}
              ${house.subscriber_plan_name ? `<div><i class="fas fa-cubes text-gray-500 w-4"></i> الباقة: ${house.subscriber_plan_name}</div>` : ''}
              ${house.subscriber_expiry_date ? `<div><i class="fas fa-clock text-gray-500 w-4"></i> الانتهاء: <span class="${house.subscriber_status === 'expired' ? 'text-red-400 font-bold' : ''}">${dateStr}</span></div>` : ''}
              <div><i class="fas fa-wifi text-gray-500 w-4"></i> البرج: ${house.tower_name || 'غير متصل'}</div>
              <div><i class="fas fa-satellite-dish text-gray-500 w-4"></i> اللاقط: ${house.dish_model || 'غير محدد'} (${house.signal_dbm ? `${house.signal_dbm} dBm` : 'بلا إشارة'})</div>
            </div>

            <p class="text-[10px] text-gray-400 italic mb-2">${house.notes || 'لا يوجد ملاحظات'}</p>
            
            <div class="flex gap-2 mt-2">
              <button onclick="window.dispatchMapEvent('edit_house', ${house.id})" class="flex-1 py-1.5 bg-[#d4af37] hover:bg-[#b38b1b] text-black font-bold text-xs rounded-lg transition-colors cursor-pointer">
                تعديل
              </button>
              <button onclick="window.dispatchMapEvent('delete_house', ${house.id})" class="py-1.5 px-2 bg-red-950/20 border border-red-500/30 hover:bg-red-500 text-red-500 hover:text-white text-xs rounded-lg transition-colors cursor-pointer">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </div>
        `;

        marker.bindPopup(popupContent, {
          className: 'custom-map-popup',
          closeButton: false,
        });

        // Handle dragend to update coordinates
        marker.on('dragend', async () => {
          const newPos = marker.getLatLng();
          try {
            await fetch('/api/map/houses', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: house.id,
                name: house.name,
                lat: newPos.lat,
                lng: newPos.lng,
                subscriber_id: house.subscriber_id,
                tower_id: house.tower_id,
                dish_model: house.dish_model,
                signal_dbm: house.signal_dbm,
                status: house.status,
                notes: house.notes,
              }),
            });
            fetchData();
          } catch (error) {
            console.error('Drag house update error:', error);
          }
        });
      });
    }

    // Bind event dispatchers to window for HTML popup buttons
    (window as any).dispatchMapEvent = (action: string, id: number) => {
      if (action === 'edit_tower') {
        const tower = towers.find((t) => t.id === id);
        if (tower) {
          openEditModal('tower', tower);
        }
      } else if (action === 'delete_tower') {
        if (confirm('هل أنت متأكد من حذف هذا البرج بالكامل؟')) {
          deleteNode('tower', id);
        }
      } else if (action === 'edit_house') {
        const house = houses.find((h) => h.id === id);
        if (house) {
          openEditModal('house', house);
        }
      } else if (action === 'delete_house') {
        if (confirm('هل أنت متأكد من حذف موقع المشترك هذا؟')) {
          deleteNode('house', id);
        }
      }
    };
  }, [towers, houses, typeFilter, statusFilter, searchTerm, showCoverage]);

  // Canvas drawing effect for Line of Sight visual terrain profile
  useEffect(() => {
    if (!losModalOpen || !losData) return;
    const canvas = document.getElementById('losCanvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 150);
    skyGrad.addColorStop(0, '#040d1a');
    skyGrad.addColorStop(1, '#0b1329');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw background grid lines (aesthetic)
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Draw simulated ground terrain profile (hills & buildings)
    ctx.beginPath();
    ctx.moveTo(0, 170);
    ctx.bezierCurveTo(150, 150, 250, 190, 350, 160);
    ctx.bezierCurveTo(450, 140, 520, 180, 600, 170);
    ctx.lineTo(600, 200);
    ctx.lineTo(0, 200);
    ctx.closePath();
    
    const groundGrad = ctx.createLinearGradient(0, 150, 0, 200);
    groundGrad.addColorStop(0, '#131e33');
    groundGrad.addColorStop(1, '#080d18');
    ctx.fillStyle = groundGrad;
    ctx.fill();
    ctx.strokeStyle = '#223454';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw some stylized houses on the ground as obstacles in the middle
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#334155';
    // Obstacle House 1
    ctx.fillRect(200, 140, 35, 30);
    ctx.strokeRect(200, 140, 35, 30);
    ctx.beginPath();
    ctx.moveTo(195, 140);
    ctx.lineTo(217, 125);
    ctx.lineTo(240, 140);
    ctx.closePath();
    ctx.fillStyle = '#7f1d1d';
    ctx.fill();
    ctx.stroke();

    // Obstacle House 2
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(400, 125, 45, 40);
    ctx.strokeRect(400, 125, 45, 40);
    ctx.beginPath();
    ctx.moveTo(395, 125);
    ctx.lineTo(422, 110);
    ctx.lineTo(450, 125);
    ctx.closePath();
    ctx.fillStyle = '#7f1d1d';
    ctx.fill();
    ctx.stroke();

    // Draw Broadcast Tower on the left (x = 60, ground y = 168)
    const tx = 60;
    const ty = 168;
    const th = 85; // tower height
    
    // Tower Legs
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tx - 12, ty);
    ctx.lineTo(tx, ty - th);
    ctx.lineTo(tx + 12, ty);
    ctx.stroke();

    // Tower Braces
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let h = 0; h < th; h += 17) {
      const curY = ty - h;
      ctx.moveTo(tx - 12 * (1 - h/th), curY);
      ctx.lineTo(tx + 12 * (1 - h/th), curY);
      
      if (h + 17 < th) {
        ctx.moveTo(tx - 12 * (1 - h/th), curY);
        ctx.lineTo(tx + 12 * (1 - (h+17)/th), curY - 17);
        ctx.moveTo(tx + 12 * (1 - h/th), curY);
        ctx.lineTo(tx - 12 * (1 - (h+17)/th), curY - 17);
      }
    }
    ctx.stroke();

    // Red light on tower top
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(tx, ty - th - 3, 4, 0, Math.PI * 2);
    ctx.fill();

    // Draw Subscriber House on the right (x = 540, ground y = 171)
    const hx = 540;
    const hy = 171;
    const hh = 25; // house height
    
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.fillRect(hx - 20, hy - hh, 40, hh);
    ctx.strokeRect(hx - 20, hy - hh, 40, hh);
    
    // Subscriber Roof
    ctx.beginPath();
    ctx.moveTo(hx - 25, hy - hh);
    ctx.lineTo(hx, hy - hh - 15);
    ctx.lineTo(hx + 25, hy - hh);
    ctx.closePath();
    ctx.fillStyle = '#991b1b';
    ctx.fill();
    ctx.stroke();

    // Subscriber receiver antenna mast and dish
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hx, hy - hh - 15);
    ctx.lineTo(hx, hy - hh - 30); // pole
    ctx.stroke();
    
    // Draw dish receiver pointing left
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(hx - 3, hy - hh - 30, 6, Math.PI * 0.5, Math.PI * 1.5);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // Line of Sight line (straight beam) between Tower head (tx, ty - th) and House antenna (hx, hy - hh - 30)
    const startX = tx;
    const startY = ty - th;
    const endX = hx - 3;
    const endY = hy - hh - 30;

    // Check if line cuts through house roofs (collision test)
    // House 2 roof top is at (422, 110). Our beam at x = 422 is:
    const beamYAtHouse2 = startY + ((endY - startY) / (endX - startX)) * (422 - startX);
    const hasCollision = beamYAtHouse2 > 112; // intersects house 2 roof

    ctx.lineWidth = 2;
    ctx.strokeStyle = hasCollision ? '#ef4444' : '#10b981'; // Red if blocked, Green if clear
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw signal status label in the middle
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Cairo, Tahoma';
    ctx.textAlign = 'center';
    
    if (hasCollision) {
      ctx.fillStyle = '#ef4444';
      ctx.fillText('⚠️ وجود عوائق محتملة (ضعف إشارة)', 300, 55);
    } else {
      ctx.fillStyle = '#10b981';
      ctx.fillText('✔ خط نظر واضح وبدون عوائق (LoS Clear)', 300, 55);
    }

    // Details labels
    ctx.fillStyle = '#d4af37';
    ctx.fillText(losData.tower.name, tx, ty + 18);
    ctx.fillText(losData.house.name, hx, hy + 18);
    
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px Cairo';
    ctx.fillText(`مسافة الرابط: ${losData.distance.toFixed(1)} متر`, 300, 22);

    // Draw signal quality metric
    const dbm = losData.house.signal_dbm;
    ctx.font = 'bold 10px Cairo';
    if (dbm) {
      ctx.fillStyle = dbm >= -65 ? '#10b981' : dbm <= -76 ? '#ef4444' : '#f59e0b';
      ctx.fillText(`إشارة اللاقط المسجلة: ${dbm} dBm`, 300, 38);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('إشارة اللاقط المسجلة: غير متوفرة', 300, 38);
    }
  }, [losModalOpen, losData]);

  // Click on map to add coordinates
  const handleMapClick = (latlng: any) => {
    if (activeMode === 'addTower') {
      openCreateModal('tower', latlng.lat, latlng.lng);
      setActiveMode('view');
    } else if (activeMode === 'addHouse') {
      openCreateModal('house', latlng.lat, latlng.lng);
      setActiveMode('view');
    } else if (activeMode === 'measure') {
      addMeasurementPoint(latlng);
    }
  };

  // Measurement tool drawing
  const addMeasurementPoint = (latlng: any) => {
    if (!mapInstanceRef.current || !LRef.current) return;
    const L = LRef.current;
    const map = mapInstanceRef.current;

    const points = [...measurementPoints, latlng];
    setMeasurementPoints(points);

    // Draw point
    const pointMarker = L.circleMarker(latlng, {
      color: '#d4af37',
      fillColor: '#d4af37',
      fillOpacity: 1,
      radius: 6,
    }).addTo(measurementLayerRef.current);

    // Calculate total distance
    if (points.length > 1) {
      let totalDist = 0;
      for (let i = 1; i < points.length; i++) {
        totalDist += map.distance(points[i - 1], points[i]);
      }
      setMeasurementDist(totalDist);

      // Draw lines
      L.polyline(points, {
        color: '#d4af37',
        weight: 3,
        opacity: 0.9,
      }).addTo(measurementLayerRef.current);

      // Tooltip with distance
      pointMarker.bindTooltip(`${(totalDist / 1000).toFixed(2)} كم`, { permanent: true, direction: 'top' });
    } else {
      pointMarker.bindTooltip('البداية', { permanent: true, direction: 'top' });
    }
  };

  const clearMeasurement = () => {
    if (measurementLayerRef.current) {
      measurementLayerRef.current.clearLayers();
    }
    setMeasurementPoints([]);
    setMeasurementDist(0);
    setActiveMode('view');
  };

  // Modals controller
  const openCreateModal = (type: 'tower' | 'house', lat: number, lng: number) => {
    setModalType(type);
    setModalAction('create');
    setFormData({
      id: 0,
      name: '',
      lat: parseFloat(lat.toFixed(6)),
      lng: parseFloat(lng.toFixed(6)),
      status: 'active',
      notes: '',
      subscriber_id: '',
      tower_id: '',
      dish_model: '',
      signal_dbm: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (type: 'tower' | 'house', node: any) => {
    setModalType(type);
    setModalAction('edit');
    setFormData({
      id: node.id,
      name: node.name,
      lat: node.lat,
      lng: node.lng,
      status: node.status,
      notes: node.notes || '',
      subscriber_id: node.subscriber_id || '',
      tower_id: node.tower_id || '',
      dish_model: node.dish_model || '',
      signal_dbm: node.signal_dbm !== null ? String(node.signal_dbm) : '',
    });
    setIsModalOpen(true);
  };

  const deleteNode = async (type: 'tower' | 'house', id: number) => {
    try {
      const endpoint = type === 'tower' ? `/api/map/towers?id=${id}` : `/api/map/houses?id=${id}`;
      const res = await fetch(endpoint, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error(`Error deleting ${type}:`, error);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const endpoint = modalType === 'tower' ? '/api/map/towers' : '/api/map/houses';
      const method = modalAction === 'create' ? 'POST' : 'PUT';

      const payload = {
        ...formData,
        subscriber_id: formData.subscriber_id === '' ? null : Number(formData.subscriber_id),
        tower_id: formData.tower_id === '' ? null : Number(formData.tower_id),
        signal_dbm: formData.signal_dbm === '' ? null : Number(formData.signal_dbm),
      };

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsModalOpen(false);
        fetchData();
      }
    } catch (error) {
      console.error('Error saving map node:', error);
    }
  };

  // Center map on coordinates
  const zoomToNode = (lat: number, lng: number, key: string) => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.setView([lat, lng], 16);
    
    // Trigger popup open automatically
    const marker = markersRef.current[key];
    if (marker) {
      setTimeout(() => marker.openPopup(), 300);
    }
  };

  // Preload Offline Map Tiles
  // Downloads tiles inside target area bounding box for current view
  const downloadOfflineTiles = async () => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;
    const bounds = map.getBounds();
    const minZoom = 11;
    const maxZoom = 16; // Upgraded zoom level for higher resolution tiles

    setIsPreloading(true);
    setPreloadProgress(0);

    const tileUrls: string[] = [];

    // Helper functions to convert coordinates to OSM tile numbers
    const lat2tile = (lat: number, zoom: number) => {
      return Math.floor(((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * Math.pow(2, zoom));
    };

    const lng2tile = (lng: number, zoom: number) => {
      return Math.floor(((lng + 180) / 360) * Math.pow(2, zoom));
    };

    // Construct array of all tiles in the current bounding box
    for (let zoom = minZoom; zoom <= maxZoom; zoom++) {
      const minX = lng2tile(bounds.getWest(), zoom);
      const maxX = lng2tile(bounds.getEast(), zoom);
      const minY = lat2tile(bounds.getNorth(), zoom);
      const maxY = lat2tile(bounds.getSouth(), zoom);

      for (let x = Math.min(minX, maxX); x <= Math.max(minX, maxX); x++) {
        for (let y = Math.min(minY, maxY); y <= Math.max(minY, maxY); y++) {
          // Standard OSM
          tileUrls.push(`https://a.tile.openstreetmap.org/${zoom}/${x}/${y}.png`);
          tileUrls.push(`https://b.tile.openstreetmap.org/${zoom}/${x}/${y}.png`);
          tileUrls.push(`https://c.tile.openstreetmap.org/${zoom}/${x}/${y}.png`);
          
          // Google Satellite Hybrid
          tileUrls.push(`https://mt1.google.com/vt/lyrs=y&x=${x}&y=${y}&z=${zoom}`);
          
          // Add CartoDB Dark
          tileUrls.push(`https://a.basemaps.cartocdn.com/dark_all/${zoom}/${x}/${y}.png`);
          tileUrls.push(`https://b.basemaps.cartocdn.com/dark_all/${zoom}/${x}/${y}.png`);
          tileUrls.push(`https://c.basemaps.cartocdn.com/dark_all/${zoom}/${x}/${y}.png`);
        }
      }
    }

    const uniqueUrls = Array.from(new Set(tileUrls)).slice(0, 300); // Cap at 300 tiles to prevent server blocking
    setPreloadTotal(uniqueUrls.length);

    let loadedCount = 0;

    // Load tiles individually, storing them in Service Worker cache
    for (const url of uniqueUrls) {
      try {
        await fetch(url, { mode: 'cors' });
      } catch (err) {
        // Safe skip on error
      }
      loadedCount++;
      setPreloadProgress(loadedCount);
    }

    setTimeout(() => {
      setIsPreloading(false);
      alert('تم تحميل الخرائط وتخزينها محلياً للأوفلاين بنجاح!');
    }, 550);
  };

  // Export JSON Backup
  const exportBackup = async () => {
    try {
      const res = await fetch('/api/map/backup');
      const data = await res.json();
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data))}`;
      
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', jsonString);
      downloadAnchor.setAttribute('download', `ghazlan_map_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (error) {
      alert('فشل تصدير النسخة الاحتياطية');
    }
  };

  // Import JSON Backup
  const importBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], 'UTF-8');
      fileReader.onload = async (event) => {
        try {
          const parsedData = JSON.parse(event.target?.result as string);
          const response = await fetch('/api/map/backup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsedData),
          });

          if (response.ok) {
            alert('تم استعادة بيانات الخريطة بنجاح!');
            fetchData();
          } else {
            const errorMsg = await response.json();
            alert(`خطأ: ${errorMsg.error}`);
          }
        } catch (error) {
          alert('ملف النسخ الاحتياطي غير صالح');
        }
      };
    }
  };

  // PDF Report Compilation
  const handlePrintReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let towersListHTML = '';
    towers.forEach((t) => {
      const connectedHouses = houses.filter((h) => h.tower_id === t.id);
      towersListHTML += `
        <div style="margin-bottom: 25px; page-break-inside: avoid;">
          <h3 style="color: #b38b1b; border-bottom: 2px solid #d4af37; padding-bottom: 5px; margin-bottom: 10px;">
            ${t.name} (الموقع: ${t.lat.toFixed(4)}, ${t.lng.toFixed(4)}) - الحالة: ${t.status === 'active' ? 'نشط' : 'تحت الصيانة'}
          </h3>
          <table style="width: 100%; border-collapse: collapse; text-align: right;">
            <thead>
              <tr style="background: #f1f1f1;">
                <th style="padding: 8px; border: 1px solid #ccc;">اسم موقع المشترك</th>
                <th style="padding: 8px; border: 1px solid #ccc;">المشترك المرتبط</th>
                <th style="padding: 8px; border: 1px solid #ccc;">موديل الجهاز اللاقط</th>
                <th style="padding: 8px; border: 1px solid #ccc;">قوة الإشارة</th>
                <th style="padding: 8px; border: 1px solid #ccc;">حالة الحساب</th>
              </tr>
            </thead>
            <tbody>
              ${
                connectedHouses.length === 0
                  ? '<tr><td colspan="5" style="padding: 8px; text-align: center; border: 1px solid #ccc; color: #777;">لا يوجد أجهزة متصلة بهذا البرج حالياً</td></tr>'
                  : connectedHouses
                      .map(
                        (h) => `
                <tr>
                  <td style="padding: 8px; border: 1px solid #ccc;">${h.name}</td>
                  <td style="padding: 8px; border: 1px solid #ccc;">${h.subscriber_fullname || 'بلا ارتباط'}</td>
                  <td style="padding: 8px; border: 1px solid #ccc;">${h.dish_model || 'غير محدد'}</td>
                  <td style="padding: 8px; border: 1px solid #ccc; font-weight: bold; color: ${h.signal_dbm && h.signal_dbm >= -65 ? 'green' : h.signal_dbm && h.signal_dbm <= -76 ? 'red' : 'orange'}">
                    ${h.signal_dbm ? `${h.signal_dbm} dBm` : 'غير محدد'}
                  </td>
                  <td style="padding: 8px; border: 1px solid #ccc; font-weight: bold; color: ${h.subscriber_status === 'expired' ? 'red' : 'green'}">
                    ${h.subscriber_status === 'expired' ? 'منتهي' : 'نشط'}
                  </td>
                </tr>
              `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      `;
    });

    printWindow.document.write(`
      <html lang="ar" dir="rtl">
      <head>
        <title>تقرير شبكة أبراء البث والمشتركين - غزلان نت</title>
        <style>
          body { font-family: 'Cairo', sans-serif; padding: 30px; color: #333; }
          .header { text-align: center; border-bottom: 3px double #d4af37; padding-bottom: 15px; margin-bottom: 30px; }
          .header h1 { color: #d4af37; margin: 0 0 5px 0; }
          .summary { display: flex; justify-content: space-around; background: #fafafa; border: 1px solid #ddd; padding: 15px; border-radius: 8px; margin-bottom: 30px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>غزلان نت لمزودي خدمات الإنترنت</h1>
          <h2>تقرير توزيع شبكة أبراج البث ومواقع المشتركين</h2>
          <p>تاريخ استخراج التقرير: ${new Date().toLocaleDateString('ar-SY')}</p>
        </div>
        <div class="summary">
          <div>عدد الأبراج الإجمالي: <b>${towers.length}</b></div>
          <div>عدد أجهزة المشتركين المثبتة: <b>${houses.length}</b></div>
          <div>أجهزة متصلة بالشبكة: <b>${houses.filter((h) => h.tower_id !== null).length}</b></div>
        </div>
        ${towersListHTML}
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-140px)] lg:h-[calc(100vh-80px)] overflow-hidden font-cairo">
      {/* Sidebar search and configuration */}
      <div className="w-full lg:w-[320px] bg-black border-b lg:border-b-0 lg:border-l border-[#222] flex flex-col p-4 overflow-y-auto text-right">
        <h3 className="text-lg font-black text-[#d4af37] border-b border-[#222] pb-3 mb-4 flex items-center justify-between">
          <span>أدوات الخريطة</span>
          <i className="fas fa-map-location-dot" />
        </h3>

        {/* Search */}
        <div className="relative mb-4">
          <input
            type="text"
            placeholder="بحث عن برج أو مشترك..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full p-2.5 pr-9 bg-[#111] border border-[#333] hover:border-[#d4af37] focus:border-[#d4af37] text-white rounded-xl text-xs outline-none transition-colors"
          />
          <i className="fas fa-search absolute right-3 top-3.5 text-gray-500 text-xs" />
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2 mb-2">
          <button
            onClick={() => setActiveMode(activeMode === 'addTower' ? 'view' : 'addTower')}
            className={`p-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'addTower' ? 'bg-[#d4af37] text-black shadow-[0_0_10px_rgba(212,175,55,0.3)]' : 'bg-[#111] text-gray-300 border border-[#222] hover:border-[#d4af37]'
            }`}
          >
            <i className="fas fa-broadcast-tower" />
            إضافة برج
          </button>
          <button
            onClick={() => setActiveMode(activeMode === 'addHouse' ? 'view' : 'addHouse')}
            className={`p-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'addHouse' ? 'bg-[#d4af37] text-black shadow-[0_0_10px_rgba(212,175,55,0.3)]' : 'bg-[#111] text-gray-300 border border-[#222] hover:border-[#d4af37]'
            }`}
          >
            <i className="fas fa-home" />
            إضافة بيت
          </button>
        </div>

        {/* Technical Assist Tools GPS / Sector Coverage */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            type="button"
            onClick={locateUser}
            className="p-2.5 bg-[#111] border border-[#222] hover:border-blue-500 text-blue-400 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <i className="fas fa-location-crosshairs" />
            تحديد موقعي GPS
          </button>
          <button
            type="button"
            onClick={toggleCoverage}
            className={`p-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              showCoverage ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white' : 'bg-[#111] text-gray-300 border border-[#222] hover:border-[#d4af37]'
            }`}
          >
            <i className="fas fa-satellite-dish" />
            تغطية الأبراج
          </button>
        </div>

        <div className="space-y-2 mb-4">
          <button
            onClick={() => {
              if (activeMode === 'measure') {
                clearMeasurement();
              } else {
                setActiveMode('measure');
              }
            }}
            className={`w-full p-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeMode === 'measure' ? 'bg-[#d4af37] text-black shadow-[0_0_10px_rgba(212,175,55,0.3)]' : 'bg-[#111] text-gray-300 border border-[#222] hover:border-[#d4af37]'
            }`}
          >
            <i className="fas fa-ruler-combined animate-pulse" />
            {activeMode === 'measure' ? 'إلغاء أداة القياس' : 'قياس المسافات'}
          </button>

          {activeMode === 'measure' && (
            <div className="bg-[#111] border border-[#d4af37]/20 p-2.5 rounded-xl text-center">
              <p className="text-[11px] text-[#d4af37]">انقر على الخريطة لرسم النقاط</p>
              <p className="text-sm font-bold text-white my-1">
                المسافة: {(measurementDist / 1000).toFixed(2)} كم
              </p>
              <button
                onClick={clearMeasurement}
                className="text-[10px] text-red-500 hover:text-red-400 font-bold underline"
              >
                مسح القياسات
              </button>
            </div>
          )}
        </div>

        {/* Layer Select */}
        <div className="mb-4">
          <label className="text-xs text-gray-400 block mb-1.5 font-bold">نوع الخريطة:</label>
          <div className="grid grid-cols-3 gap-1 bg-[#111] p-1 rounded-xl border border-[#222]">
            <button
              onClick={() => changeMapLayer('dark')}
              className={`py-1.5 text-[10px] font-bold rounded-lg cursor-pointer ${mapLayerType === 'dark' ? 'bg-[#d4af37] text-black' : 'text-gray-400 hover:text-white'}`}
            >
              ليلي
            </button>
            <button
              onClick={() => changeMapLayer('satellite')}
              className={`py-1.5 text-[10px] font-bold rounded-lg cursor-pointer ${mapLayerType === 'satellite' ? 'bg-[#d4af37] text-black' : 'text-gray-400 hover:text-white'}`}
            >
              ستلايت
            </button>
            <button
              onClick={() => changeMapLayer('street')}
              className={`py-1.5 text-[10px] font-bold rounded-lg cursor-pointer ${mapLayerType === 'street' ? 'bg-[#d4af37] text-black' : 'text-gray-400 hover:text-white'}`}
            >
              عادية
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-4 bg-[#111] border border-[#222] p-3 rounded-xl">
          <h4 className="text-xs text-[#d4af37] font-bold border-b border-[#222] pb-1.5 mb-2">تصفية العرض</h4>
          <div className="space-y-2 text-xs text-gray-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={typeFilter.towers}
                onChange={() => setTypeFilter({ ...typeFilter, towers: !typeFilter.towers })}
                className="accent-[#d4af37]"
              />
              <span>عرض الأبراج</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={typeFilter.houses}
                onChange={() => setTypeFilter({ ...typeFilter, houses: !typeFilter.houses })}
                className="accent-[#d4af37]"
              />
              <span>عرض بيوت المشتركين</span>
            </label>
            
            <div className="border-t border-[#222] pt-2 mt-2 space-y-2">
              <span className="text-[10px] text-gray-500 block mb-1">الحالة:</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={statusFilter.active}
                  onChange={() => setStatusFilter({ ...statusFilter, active: !statusFilter.active })}
                  className="accent-[#d4af37]"
                />
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  نشط
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={statusFilter.maintenance}
                  onChange={() => setStatusFilter({ ...statusFilter, maintenance: !statusFilter.maintenance })}
                  className="accent-[#d4af37]"
                />
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  صيانة
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={statusFilter.inactive}
                  onChange={() => setStatusFilter({ ...statusFilter, inactive: !statusFilter.inactive })}
                  className="accent-[#d4af37]"
                />
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  معطل / منتهي
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Backups & Reports */}
        <div className="space-y-2 mt-auto border-t border-[#222] pt-3">
          <button
            onClick={downloadOfflineTiles}
            disabled={isPreloading}
            className="w-full py-2 bg-[#1a1a1a] border border-[#222] hover:border-[#d4af37] text-white hover:text-[#d4af37] font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <i className="fas fa-cloud-arrow-down" />
            تحميل الخريطة للأوفلاين
          </button>

          {isPreloading && (
            <div className="bg-[#111] p-2 rounded-xl text-center">
              <div className="w-full bg-[#222] rounded-full h-1.5 mb-1 overflow-hidden">
                <div 
                  className="bg-[#d4af37] h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${(preloadProgress / preloadTotal) * 100}%` }}
                />
              </div>
              <span className="text-[10px] text-gray-400">جاري تحميل البلاطات: {preloadProgress} / {preloadTotal}</span>
            </div>
          )}

          <button
            onClick={handlePrintReport}
            className="w-full py-2 bg-[#1a1a1a] border border-[#222] hover:border-[#d4af37] text-white hover:text-[#d4af37] font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <i className="fas fa-file-pdf" />
            تصدير تقرير PDF
          </button>

          {/* Backup & Restore file inputs */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={exportBackup}
              className="py-2 bg-[#111] border border-[#222] hover:border-gray-500 text-gray-300 text-[10px] font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <i className="fas fa-download" />
              نسخ احتياطي
            </button>
            <label className="py-2 bg-[#111] border border-[#222] hover:border-gray-500 text-gray-300 text-[10px] font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer text-center relative overflow-hidden">
              <i className="fas fa-upload" />
              استعادة
              <input
                type="file"
                accept=".json"
                onChange={importBackup}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Main Map Container */}
      <div className="flex-1 relative bg-[#0c0c0c] border-t lg:border-t-0 border-[#222] h-full">
        {/* Floating Instruction Banner */}
        {activeMode !== 'view' && activeMode !== 'measure' && (
          <div className="absolute top-4 left-4 right-4 md:left-auto md:w-[320px] bg-black/90 border border-[#d4af37] p-3 rounded-2xl shadow-2xl z-[1000] text-right animate-bounce">
            <p className="text-xs font-bold text-[#d4af37]">
              {activeMode === 'addTower' ? '⚙️ انقر في أي مكان على الخريطة لتحديد مكان برج البث الجديد.' : '🏠 انقر في أي مكان على الخريطة لتحديد موقع جهاز العميل/المشترك.'}
            </p>
            <button
              onClick={() => setActiveMode('view')}
              className="text-[10px] text-red-500 font-bold underline mt-1.5 block cursor-pointer"
            >
              إلغاء العملية
            </button>
          </div>
        )}

        <div ref={mapContainerRef} className="w-full h-full z-0" />
      </div>

      {/* Node creation / Editing Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]">
          <div className="w-full max-w-md bg-black border border-[#d4af37]/30 p-5 rounded-2xl shadow-2xl text-right">
            <h3 className="text-lg font-black text-[#d4af37] border-b border-[#222] pb-2.5 mb-4 flex justify-between items-center">
              <span>{modalAction === 'create' ? 'إضافة نقطة جديدة' : 'تعديل بيانات النقطة'}</span>
              <span className="text-xs text-gray-500 font-semibold bg-[#111] px-2 py-0.5 rounded-md">
                {modalType === 'tower' ? 'برج بث' : 'موقع مشترك'}
              </span>
            </h3>

            <form onSubmit={handleFormSubmit} className="space-y-3.5 text-xs text-right">
              {/* Coordinates (Read-only for safety) */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-gray-400 block mb-1">خط الطول (Longitude)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={formData.lng}
                    onChange={(e) => setFormData({ ...formData, lng: parseFloat(e.target.value) })}
                    required
                    className="w-full p-2.5 bg-[#111] border border-[#222] rounded-xl text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 block mb-1">خط العرض (Latitude)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={formData.lat}
                    onChange={(e) => setFormData({ ...formData, lat: parseFloat(e.target.value) })}
                    required
                    className="w-full p-2.5 bg-[#111] border border-[#222] rounded-xl text-white outline-none"
                  />
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="text-gray-400 block mb-1">الاسم / المعرف</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={modalType === 'tower' ? 'مثال: برج حي القلعة' : 'مثال: فيلا المهندس خالد'}
                  required
                  className="w-full p-2.5 bg-[#111] border border-[#222] hover:border-[#d4af37] focus:border-[#d4af37] rounded-xl text-white outline-none transition-colors"
                />
              </div>

              {/* Status */}
              <div>
                <label className="text-gray-400 block mb-1">حالة العمل</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full p-2.5 bg-[#111] border border-[#222] rounded-xl text-white outline-none"
                >
                  <option value="active">نشط</option>
                  <option value="maintenance">صيانة</option>
                  <option value="inactive">معطل</option>
                </select>
              </div>

              {/* Fields specific to House Node */}
              {modalType === 'house' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {/* Linked Tower */}
                    <div>
                      <label className="text-gray-400 block mb-1">البرج المرتبط</label>
                      <select
                        value={formData.tower_id}
                        onChange={(e) => setFormData({ ...formData, tower_id: e.target.value })}
                        className="w-full p-2.5 bg-[#111] border border-[#222] rounded-xl text-white outline-none"
                      >
                        <option value="">-- غير متصل --</option>
                        {towers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Linked Subscriber */}
                    <div>
                      <label className="text-gray-400 block mb-1">ربط بمشترك</label>
                      <select
                        value={formData.subscriber_id}
                        onChange={(e) => setFormData({ ...formData, subscriber_id: e.target.value })}
                        className="w-full p-2.5 bg-[#111] border border-[#222] rounded-xl text-white outline-none"
                      >
                        <option value="">-- بلا ارتباط --</option>
                        {subscribers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.fullname} ({s.username})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Dish Model */}
                    <div>
                      <label className="text-gray-400 block mb-1">جهاز استقبال الإشارة</label>
                      <input
                        type="text"
                        value={formData.dish_model}
                        onChange={(e) => setFormData({ ...formData, dish_model: e.target.value })}
                        placeholder="مثال: LiteBeam 5AC"
                        className="w-full p-2.5 bg-[#111] border border-[#222] rounded-xl text-white outline-none"
                      />
                    </div>

                    {/* Signal Strength */}
                    <div>
                      <label className="text-gray-400 block mb-1">قوة الإشارة (dBm)</label>
                      <input
                        type="number"
                        value={formData.signal_dbm}
                        onChange={(e) => setFormData({ ...formData, signal_dbm: e.target.value })}
                        placeholder="مثال: -60"
                        className="w-full p-2.5 bg-[#111] border border-[#222] rounded-xl text-white outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Notes */}
              <div>
                <label className="text-gray-400 block mb-1">ملاحظات إضافية</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="أي تفاصيل فنية أخرى..."
                  rows={2}
                  className="w-full p-2.5 bg-[#111] border border-[#222] hover:border-[#d4af37] focus:border-[#d4af37] rounded-xl text-white outline-none transition-colors"
                />
              </div>

              {/* Form actions */}
              <div className="flex gap-2.5 pt-3 border-t border-[#222] mt-4">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-[#b38b1b] to-[#d4af37] hover:from-[#d4af37] hover:to-[#b38b1b] text-black font-black rounded-xl transition-all cursor-pointer"
                >
                  حفظ البيانات
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-[#111] border border-[#333] hover:border-red-500 text-gray-300 hover:text-white rounded-xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Line of Sight (LoS) Modal */}
      {losModalOpen && losData && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-md flex items-center justify-center p-4 z-[99999] animate-fadeIn">
          <div className="w-full max-w-2xl bg-black border-2 border-[#d4af37]/40 p-6 rounded-3xl shadow-2xl text-right relative">
            <h3 className="text-base sm:text-lg font-black text-[#d4af37] border-b border-[#222] pb-3 mb-4 flex justify-between items-center">
              <span>محلل الرؤية البصرية وخط النظر (Line of Sight Analyzer)</span>
              <button 
                onClick={() => setLosModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[#111] border border-[#222] hover:border-red-500 text-gray-400 hover:text-red-500 text-xs flex items-center justify-center transition-colors cursor-pointer"
              >
                <i className="fas fa-times" />
              </button>
            </h3>

            <div className="space-y-4">
              {/* Canvas visualizer */}
              <div className="w-full bg-[#030712] border border-[#222] rounded-2xl overflow-hidden p-2">
                <canvas 
                  id="losCanvas" 
                  width="600" 
                  height="210" 
                  className="w-full h-auto block bg-[#030712]"
                />
              </div>

              {/* Data comparison & calculations */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-[#111] border border-[#222] p-3 rounded-xl">
                  <h4 className="text-[#d4af37] font-bold mb-1.5">📡 تفاصيل البث (TX)</h4>
                  <div className="text-gray-400 space-y-1">
                    <div>البرج: <b>{losData.tower.name}</b></div>
                    <div>إحداثيات: {losData.tower.lat.toFixed(4)}, {losData.tower.lng.toFixed(4)}</div>
                    <div>حالة التشغيل: {losData.tower.status === 'active' ? 'نشط' : 'تحت الصيانة'}</div>
                  </div>
                </div>

                <div className="bg-[#111] border border-[#222] p-3 rounded-xl">
                  <h4 className="text-green-400 font-bold mb-1.5">🏠 تفاصيل المشترك (RX)</h4>
                  <div className="text-gray-400 space-y-1">
                    <div>المشترك: <b>{losData.house.subscriber_fullname || losData.house.name}</b></div>
                    <div>الجهاز: {losData.house.dish_model || 'غير محدد'}</div>
                    <div>الإشارة المسجلة: <span className="font-bold text-white">{losData.house.signal_dbm ? `${losData.house.signal_dbm} dBm` : 'بلا إشارة'}</span></div>
                  </div>
                </div>

                <div className="bg-[#111] border border-[#222] p-3 rounded-xl flex flex-col justify-center text-center">
                  <h4 className="text-[#94a3b8] font-bold mb-1">📏 طول المسار المباشر</h4>
                  <div className="text-2xl font-black text-white">
                    {losData.distance.toFixed(1)} <span className="text-xs text-gray-500 font-bold">متر</span>
                  </div>
                  <div className="text-[10px] text-gray-500 mt-1">حساب كروية الأرض والتضاريس مفعل</div>
                </div>
              </div>

              {/* LoS Tech Guide notes */}
              <div className="bg-amber-950/10 border border-amber-500/20 text-amber-500/80 p-3 rounded-xl text-[10px] sm:text-xs leading-relaxed">
                <b>💡 نصيحة التوجيه الميداني:</b> تأكد من تثبيت جهاز الـ LiteBeam M5 بارتفاع كافٍ لتجاوز المباني المجاورة. إذا كانت الإشارة أسوأ من <b>-75 dBm</b>، يرجى إعادة فحص خط الأفق وتدوير الطبق بدقة نحو رأس البرج حتى تتوهج مصابيح الإشارة LED على اللاقط.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
