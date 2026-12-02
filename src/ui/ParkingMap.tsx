import { Camera, Map, Marker, TransformRequestManager, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { CarPark } from '../parking/types.ts';
import type { ParkingMetadata } from '../storage/repository.ts';
import { getParkDisplay } from './presentation.ts';

export interface MapPark { metadata: ParkingMetadata; live?: CarPark; }
interface Props {
  parks: MapPark[];
  position: [number, number] | null;
  selectedId: string | null;
  usable: boolean;
  focus: [number, number] | null;
  onSelect: (id: string) => void;
}
const colors = {good:'#146c51',bad:'#a1372a',unknown:'#646976'};
// Rasterbeschriftungen umgehen den im Emulator beobachteten Vektor-Glyphenfehler.
// Nur sichtbare Tiles; kein Prefetch/Offline-Download. Native HTTP-Caches bleiben aktiv.
TransformRequestManager.addHeader({id:'osm-app-identification',match:'^https://tile\\.openstreetmap\\.org/',name:'User-Agent',value:'ParkenAmberg/0.2 (university project; https://github.com/pleonastic6/APPP)'});
const mapStyle=JSON.stringify({version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,attribution:'© OpenStreetMap-Mitwirkende'}},layers:[{id:'osm-raster',type:'raster',source:'osm'}]});

export function ParkingMap({parks,position,selectedId,usable,focus,onSelect}:Props) {
  const camera = useRef<CameraRef>(null);
  const [status,setStatus] = useState('Karte lädt …');
  useEffect(() => {
    if (focus) camera.current?.flyTo({center:focus,zoom:15,duration:450});
  },[focus]);
  const points=parks.flatMap(p=>p.metadata.coordinate?[p.metadata.coordinate]:[]);
  const bounds:[number,number,number,number]=points.length
    ? [Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]
    : [11.84,49.43,11.88,49.46];
  return <View style={styles.container}>
    <Map style={styles.map} mapStyle={mapStyle} attribution
      onDidFinishLoadingStyle={() => setStatus('© OpenStreetMap · Onlinekarte')}
      onDidFailLoadingMap={() => setStatus('Karte nicht erreichbar · Liste bleibt verfügbar')}>
      <Camera ref={camera} initialViewState={{bounds,padding:{top:55,right:45,bottom:40,left:45}}} />
      {parks.map(({metadata,live}) => {
        if (!metadata.coordinate) return null;
        const display=getParkDisplay(live,usable);
        return <Marker key={metadata.id} id={`parking-${metadata.id}`} lngLat={metadata.coordinate} onPress={() => onSelect(metadata.id)}>
          <View accessibilityLabel={`${metadata.name}: ${display.label}`} style={[styles.marker,{backgroundColor:colors[display.tone]},selectedId===metadata.id && styles.selected]}>
            <Text style={styles.symbol}>P</Text><Text style={styles.value}>{display.value}</Text>
          </View>
        </Marker>;
      })}
      {position && <Marker id="current-position" lngLat={position}><View accessibilityLabel="Dein Standort" style={styles.position}/></Marker>}
    </Map>
    <Text pointerEvents="none" style={styles.status} testID="map-status">{status}</Text>
  </View>;
}
const styles=StyleSheet.create({
  container:{flex:1,minHeight:170,backgroundColor:'#e7eceb'},map:{flex:1},
  marker:{minWidth:50,height:42,borderRadius:8,borderWidth:2,borderColor:'#fff',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,paddingHorizontal:7},
  selected:{borderWidth:3,borderColor:'#284dcb'},symbol:{fontSize:15,color:'#fff',fontWeight:'800'},value:{fontSize:15,color:'#fff',fontWeight:'700'},
  position:{width:20,height:20,borderRadius:10,backgroundColor:'#284dcb',borderWidth:3,borderColor:'#fff'},
  status:{position:'absolute',top:8,left:8,right:8,color:'#20304a',backgroundColor:'#fffffff0',paddingHorizontal:9,paddingVertical:5,fontSize:11,borderRadius:4},
});
