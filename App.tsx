import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useParkingApp } from './src/app/useParkingApp';
import { ParkingMap } from './src/ui/ParkingMap';
import { getParkDisplay } from './src/ui/presentation';
import { trendLabel, formatAnnouncement } from './src/services/speech';
import { distanceMeters } from './src/services/geo';
import type { ParkingMetadata } from './src/storage/repository';

const color={ink:'#192642',muted:'#566078',accent:'#284dcb',paper:'#f7f8fc',line:'#d8deea',good:'#146c51',bad:'#a1372a',unknown:'#646976'};
type Tab='Karte'|'Parkhäuser'|'Suche'|'Mehr';
function Button({label,onPress,secondary=false,disabled=false}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
    style={({pressed})=>[s.button,secondary&&s.secondary,disabled&&s.disabled,pressed&&s.pressed]}>
    <Text style={[s.buttonText,secondary&&s.secondaryText]}>{label}</Text>
  </Pressable>;
}
function ParkingScreen(){
  const app=useParkingApp();
  const [tab,setTab]=useState<Tab>('Karte');
  const [onlyFavorites,setOnlyFavorites]=useState(false);
  const parks=useMemo(()=>app.metadata.map(metadata=>({metadata,live:app.data.snapshot?.carParks.find(p=>p.id===metadata.id)})),[app.metadata,app.data.snapshot]);
  const visibleParks=onlyFavorites?parks.filter(p=>app.favorites.includes(p.metadata.id)):parks;
  const selected=parks.find(p=>p.metadata.id===app.selectedId);
  const [focus,setFocus]=useState<[number,number]|null>(null);
  function select(id:string){app.setSelectedId(id);setFocus(app.metadata.find(p=>p.id===id)?.coordinate??null);setTab('Karte');}
  function nearest(){const park=app.chooseNearest();if(park)select(park.id);}
  function openSource(url:string){void Linking.openURL(url).catch(()=>app.report('Quelle konnte nicht geöffnet werden. Bitte einen Browser installieren.'));}
  function navigate(meta:ParkingMetadata){
    if(!app.position){app.report('Bitte zuerst Standort starten. Navigation braucht eine aktuelle Position.');return;}
    if(!meta.coordinate){app.report('Für dieses Ziel liegt keine geprüfte Position vor.');return;}
    const origin=`${app.position[1]},${app.position[0]}`;
    const destination=`${meta.coordinate[1]},${meta.coordinate[0]}`;
    const url=`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=driving&dir_action=navigate`;
    Alert.alert('Navigation extern öffnen?',`Standort und Ziel werden an Google Maps übergeben. Ziel: ${meta.name}. Der amtliche Marker ist keine bestätigte Einfahrt; Beschilderung beachten.`,[
      {text:'Abbrechen',style:'cancel'},
      {text:'Öffnen',onPress:()=>void Linking.openURL(url).catch(()=>app.report('Navigation nicht verfügbar. Einen Browser oder eine Karten-App installieren.'))},
    ]);
  }
  if(app.initialError)return <SafeAreaView style={s.screen}><View style={s.failure}><Text style={s.title}>Parken Amberg</Text><Text style={s.body}>{app.initialError}</Text><Button label="Erneut versuchen" onPress={app.retry}/></View></SafeAreaView>;
  if(!app.ready)return <SafeAreaView style={s.screen}><View style={s.failure}><ActivityIndicator color={color.accent}/><Text style={s.body}>Parkdatenbank wird vorbereitet …</Text></View></SafeAreaView>;
  return <SafeAreaView style={s.screen} edges={['top','bottom']}>
    <StatusBar barStyle="dark-content"/>
    <View style={s.header}>
      <View style={s.headingRow}><Text style={s.title}>Parken Amberg</Text><Text style={s.count}>{parks.length} Anlagen</Text></View>
      <Text style={s.stand} testID="data-status" accessibilityLiveRegion="polite">{app.data.mode==='cached'?'Offline / Abruffehler · ':''}{app.freshness.label}</Text>
      {app.data.error&&<Text style={s.error} numberOfLines={2}>{app.data.error}</Text>}
    </View>
    <View style={s.toolbar}>
      <Button label={app.refreshing?'Lädt …':'Aktualisieren'} onPress={()=>void app.refresh()} secondary disabled={app.refreshing}/>
      <Button label={app.gpsWorking?'GPS startet …':'Standort'} onPress={()=>void app.startGps()} secondary disabled={app.gpsWorking}/>
      <Button label="Nächstes" onPress={nearest} secondary/>
    </View>
    {(tab==='Karte'||tab==='Parkhäuser')&&<Text testID="gps-status" style={s.gps}>{app.gpsStatus}{app.position?` · ${app.position[1].toFixed(5)}, ${app.position[0].toFixed(5)}`:''}</Text>}

    {tab==='Karte'&&<View style={s.content}>
      <ParkingMap parks={parks} position={app.position} selectedId={app.selectedId} usable={app.freshness.usable} focus={focus} onSelect={select}/>
      {selected?<ScrollView style={s.details} contentContainerStyle={s.detailContent}>
        <View style={s.headingRow}><Text style={s.parkTitle}>{selected.metadata.name}</Text><Text style={[s.number,{color:color[getParkDisplay(selected.live,app.freshness.usable).tone]}]}>{getParkDisplay(selected.live,app.freshness.usable).value}</Text></View>
        <Text style={s.body}>{getParkDisplay(selected.live,app.freshness.usable).label}</Text>
        {app.freshness.kind==='same-day'&&<Text style={s.warning}>Historischer Tagesstand – keine aktuelle Zusage freier Plätze.</Text>}
        {!!selected.live?.issues.length&&<Text style={s.warning}>Quellwerte widersprüchlich oder unvollständig. Verfügbarkeit nicht bestätigt.</Text>}
        <View style={s.actionRow}>
          <Button label="Route starten" onPress={()=>navigate(selected.metadata)}/>
          <Button label={app.favorites.includes(selected.metadata.id)?'Favorit entfernen':'Als Favorit merken'} secondary onPress={()=>void app.toggleFavorite(selected.metadata.id)}/>
        </View>
        <Text style={s.label}>Öffnungszeiten</Text><Text style={s.body}>{selected.metadata.openingHours}</Text>
        <Text style={s.label}>Preis / Tarif</Text><Text style={s.body}>{selected.metadata.priceText}</Text>
        <Text style={s.label}>Lage</Text><Text style={s.body}>{selected.metadata.address}</Text>
        <Text style={s.small}>Amtlicher Kartenmarker; genaue Einfahrt nicht verifiziert.</Text>
        <Text style={s.label}>Belegung / Trend</Text><Text style={s.body}>{app.freshness.usable?`${selected.live?.occupied??'—'} belegt / ${selected.live?.capacity??'—'} gesamt · ${trendLabel(selected.live?.trend??null)}`:'Kein gültiger Tagesstand. Alte Zähler werden nicht als aktuell angezeigt.'}</Text>
        <Text style={s.small}>Preise und Zeiten: geprüft {selected.metadata.checkedAt.slice(0,10)}. Beschilderung vor Ort hat Vorrang.</Text>
        <View style={s.actionRow}><Button label="Tarifquelle öffnen" secondary onPress={()=>openSource(selected.metadata.sourceUrl)}/><Button label="Ansage anzeigen" secondary onPress={()=>{if(selected.live)app.report(formatAnnouncement(selected.live,app.freshness,selected.metadata.priceText),true);else app.report('Noch keine Belegungsdaten.');}}/></View>
      </ScrollView>:<View style={s.mapHint}><Text style={s.parkTitle}>Ein Parkplatz, der zu dir passt.</Text><Text style={s.body}>Tippe auf einen P-Marker für freie Plätze, Öffnungszeiten und Tarife. Grün: freie Plätze gemeldet · Rot: voll/geschlossen · Grau: unbekannt.</Text><Button label="Alle Parkhäuser ansehen" onPress={()=>setTab('Parkhäuser')} secondary/></View>}
    </View>}

    {tab==='Parkhäuser'&&<View style={s.content}>
      <View style={s.filterRow}><Text style={s.body}>Nur Favoriten</Text><Switch accessibilityLabel="Nur Favoriten anzeigen" value={onlyFavorites} onValueChange={setOnlyFavorites} trackColor={{true:color.accent}}/></View>
      <ScrollView contentContainerStyle={s.list}>
        {!visibleParks.length&&<Text style={s.body}>Noch keine Favoriten. Bei einem Parkhaus „Merken“ wählen.</Text>}
        {visibleParks.map(({metadata,live})=>{
          const display=getParkDisplay(live,app.freshness.usable);
          const distance=app.position&&metadata.coordinate?Math.round(distanceMeters(app.position,metadata.coordinate)):null;
          return <View style={s.listRow} key={metadata.id}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${metadata.name}, ${display.label}, Details öffnen`} onPress={()=>select(metadata.id)} style={s.listMain}>
              <View style={s.listNumber}><Text style={[s.number,{color:color[display.tone]}]}>{display.value}</Text><Text style={s.small}>frei</Text></View>
              <View style={s.listCopy}><Text style={s.parkTitle}>{metadata.name}</Text><Text style={s.small}>{display.label}{distance!==null?` · ${distance} m Luftlinie`:''}</Text><Text style={s.small} numberOfLines={1}>{metadata.openingHours}</Text></View>
            </Pressable>
            <Button label={app.favorites.includes(metadata.id)?'Gemerkt':'Merken'} secondary onPress={()=>void app.toggleFavorite(metadata.id)}/>
          </View>;
        })}
        {app.freshness.kind==='same-day'&&<Text style={s.warning}>Alle Zähler beziehen sich nur auf den angegebenen historischen Tagesstand.</Text>}
      </ScrollView>
    </View>}

    {tab==='Suche'&&<ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Text style={s.pageTitle}>Frag nach deinem Parkplatz.</Text>
      <Text style={s.body}>Zum Beispiel „Welche Parkhäuser sind frei?“, „Welche sind geöffnet?“, „Meine Favoriten“ oder „Nächstes Parkhaus“.</Text>
      <Button label={app.listening?'Aufnahme beenden':'Sprachsuche starten'} onPress={()=>void app.listen()}/>
      <Text style={s.small}>Das Mikrofon läuft nur nach deinem Start. Der Android-Erkennungsdienst kann Sprache online verarbeiten.</Text>
      <TextInput accessibilityLabel="Parkhausanfrage als Text" placeholder="Welche Parkhäuser sind frei?" placeholderTextColor={color.muted} style={s.input} value={app.searchText} onChangeText={app.setSearchText} onSubmitEditing={()=>app.handleVoice(app.searchText)} returnKeyType="search"/>
      <Button label="Anfrage auswerten" secondary onPress={()=>app.handleVoice(app.searchText)} disabled={!app.searchText.trim()}/>
      {!!app.transcript&&<View style={s.response}><Text style={s.label}>Deine Anfrage</Text><Text style={s.body}>{app.transcript}</Text></View>}
      <Text style={s.label}>Antwort</Text><Text accessibilityLiveRegion="polite" testID="voice-answer" style={s.body}>{app.notice||'Die Antwort erscheint hier. Ton lässt sich unter Mehr einschalten.'}</Text>
    </ScrollView>}

    {tab==='Mehr'&&<ScrollView contentContainerStyle={s.page}>
      <Text style={s.pageTitle}>Unterwegs gut informiert.</Text>
      <View style={s.setting}><View style={s.settingCopy}><Text style={s.parkTitle}>Sprachausgabe</Text><Text style={s.small}>Ansagen und Antworten vorlesen.</Text></View><Switch accessibilityLabel="Sprachausgabe" value={app.settings.voiceEnabled} onValueChange={v=>void app.updateSettings({voiceEnabled:v})} trackColor={{true:color.accent}}/></View>
      <View style={s.setting}><View style={s.settingCopy}><Text style={s.parkTitle}>Annäherungshinweise</Text><Text style={s.small}>Im Vordergrund bei höchstens 180 m Entfernung. Erneut nach Verlassen von 300 m; mindestens 2 Minuten Abstand.</Text></View><Switch accessibilityLabel="Annäherungshinweise" value={app.settings.proximityEnabled} onValueChange={v=>void app.updateSettings({proximityEnabled:v})} trackColor={{true:color.accent}}/></View>
      <View style={s.setting}><View style={s.settingCopy}><Text style={s.parkTitle}>Nur Favoriten unterwegs</Text><Text style={s.small}>Beschränkt Annäherungshinweise und „Nächstes“.</Text></View><Switch accessibilityLabel="Nur Favoriten unterwegs" value={app.settings.favoritesOnly} onValueChange={v=>void app.updateSettings({favoritesOnly:v})} trackColor={{true:color.accent}}/></View>
      <Text style={s.label}>Offline & Aktualität</Text><Text style={s.body}>Parkdaten werden in SQLite gespeichert. Ohne erfolgreichen Abruf werden nur Quellstände vom selben Kalendertag in Europe/Berlin als historische Werte verwendet. Beim Tageswechsel werden alte Verfügbarkeiten ausgeblendet. Ein erfolgreicher Download allein macht veraltete Daten nicht aktuell.</Text>
      <Text style={s.label}>Karte & Navigation</Text><Text style={s.body}>Online-Karte: © OpenStreetMap-Mitwirkende (Standard-Rastertiles; keine Offline-Vorladung). Keine garantierte Offline-Karte. Navigation wird auf Wunsch in Google Maps / im Browser geöffnet; dabei werden Standort und Ziel übertragen. Keine Hintergrundortung und kein Standortverlauf in der Datenbank.</Text>
      <Text style={s.label}>Datenhinweise</Text><Text style={s.body}>Trendcodes werden ohne unbelegte Interpretation angezeigt. Tarife sind Regeltarife mit Quellenstand, keine Preisgarantie. Kino-Öffnungszeiten und separate Kurfürstenbad-Parkdeck-Zeiten sind nicht sicher bekannt. Straßenbeschilderung und Sperrungen beachten. Die App nicht während der Fahrt bedienen.</Text>
      <View style={s.actionRow}><Button label="Städtische Parkinfo" secondary onPress={()=>openSource('https://www.amberg.de/parken')}/><Button label="OSM-Lizenzhinweis" secondary onPress={()=>openSource('https://www.openstreetmap.org/copyright')}/></View>
      <Text style={s.small}>APPP · React Native / TypeScript · Version 0.2.0. Karten-/Sprachdienste benötigen gegebenenfalls Internet. Aktuelle Standortfreigabe kann in Android jederzeit entzogen werden.</Text>
    </ScrollView>}

    {!!app.notice&&tab!=='Suche'&&<Pressable accessibilityRole="button" accessibilityLabel="Hinweis schließen" onPress={()=>app.setNotice('')} style={s.notice}><Text style={s.noticeText} numberOfLines={3} accessibilityLiveRegion="polite">{app.notice}</Text><Text style={s.small}>Tippen zum Schließen</Text></Pressable>}
    <View style={s.tabs}>{(['Karte','Parkhäuser','Suche','Mehr'] as Tab[]).map(name=><Pressable key={name} accessibilityRole="tab" accessibilityState={{selected:tab===name}} onPress={()=>setTab(name)} style={[s.tab,tab===name&&s.tabSelected]}><Text style={[s.tabText,tab===name&&s.tabTextSelected]}>{name}</Text></Pressable>)}</View>
  </SafeAreaView>;
}
export default function App(){return <SafeAreaProvider><ParkingScreen/></SafeAreaProvider>;}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:color.paper},header:{paddingHorizontal:18,paddingTop:12,paddingBottom:8},headingRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:12},
  title:{fontSize:25,fontWeight:'800',color:color.ink,letterSpacing:-0.6},count:{fontSize:12,color:color.muted},stand:{fontSize:12,color:color.muted,marginTop:5,lineHeight:17},error:{fontSize:12,color:color.bad,lineHeight:17,marginTop:4},
  toolbar:{paddingHorizontal:14,flexDirection:'row',gap:6,paddingBottom:6},button:{minHeight:44,backgroundColor:color.accent,paddingHorizontal:13,paddingVertical:11,borderRadius:8,alignItems:'center',justifyContent:'center'},buttonText:{color:'#fff',fontSize:13,fontWeight:'700'},secondary:{backgroundColor:'#e9edf8'},secondaryText:{color:'#243f9d'},disabled:{opacity:0.45},pressed:{opacity:0.7},
  gps:{fontSize:11,color:color.muted,paddingHorizontal:18,paddingBottom:8,lineHeight:15},content:{flex:1},details:{maxHeight:'47%',backgroundColor:color.paper},detailContent:{padding:18,gap:5,paddingBottom:24},mapHint:{padding:18,gap:10},parkTitle:{fontSize:17,fontWeight:'700',color:color.ink,flexShrink:1},number:{fontSize:29,fontWeight:'800',fontVariant:['tabular-nums']},body:{fontSize:14,lineHeight:21,color:color.ink},small:{fontSize:12,lineHeight:17,color:color.muted},label:{fontSize:14,fontWeight:'700',color:color.ink,marginTop:13,marginBottom:2},warning:{fontSize:12,lineHeight:17,color:'#84520d'},actionRow:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:9},
  filterRow:{paddingHorizontal:18,paddingVertical:5,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},list:{paddingHorizontal:16,paddingBottom:20},listRow:{borderBottomWidth:1,borderBottomColor:color.line,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:8},listMain:{flex:1,flexDirection:'row',alignItems:'center',gap:12,minHeight:65},listCopy:{flex:1,gap:3},listNumber:{minWidth:47,alignItems:'center'},
  page:{padding:20,gap:14,paddingBottom:36},pageTitle:{fontSize:28,lineHeight:33,fontWeight:'800',color:color.ink,letterSpacing:-0.6},input:{borderWidth:1,borderColor:'#9da9c0',backgroundColor:'#fff',borderRadius:8,minHeight:50,paddingHorizontal:13,fontSize:15,color:color.ink},response:{paddingTop:8},setting:{paddingVertical:12,borderBottomWidth:1,borderBottomColor:color.line,flexDirection:'row',alignItems:'center',gap:16},settingCopy:{flex:1,gap:4},
  tabs:{flexDirection:'row',backgroundColor:'#fff',borderTopWidth:1,borderTopColor:color.line,paddingHorizontal:8,paddingVertical:7},tab:{flex:1,minHeight:46,alignItems:'center',justifyContent:'center',borderRadius:7},tabSelected:{backgroundColor:'#e9edf8'},tabText:{fontSize:13,fontWeight:'600',color:color.muted},tabTextSelected:{color:'#243f9d',fontWeight:'800'},
  notice:{backgroundColor:'#edf0f9',borderTopWidth:1,borderTopColor:color.line,paddingHorizontal:18,paddingVertical:9},noticeText:{fontSize:12,lineHeight:18,color:color.ink},failure:{flex:1,justifyContent:'center',padding:24,gap:18},
});
