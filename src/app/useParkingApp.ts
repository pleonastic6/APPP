import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, ToastAndroid, Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import seed from '../data/parkingMetadata.json';
import { createRepository, type ParkingMetadata, type Settings } from '../storage/repository.ts';
import { createRefreshCoordinator, type RefreshState } from './refresh.ts';
import { getFreshness, type Freshness } from '../services/freshness.ts';
import { createProximityTracker, nearestPark, distanceMeters, type Coordinate } from '../services/geo.ts';
import { answerVoiceQuery, formatAnnouncement, parseVoiceIntent } from '../services/speech.ts';

const defaults:Settings={voiceEnabled:false,proximityEnabled:true,favoritesOnly:false};
const noData:Freshness={kind:'invalid',usable:false,label:'Noch kein Parkdatenstand',sourceMs:null};
type Repo=ReturnType<typeof createRepository>;

export function useParkingApp() {
  const [metadata,setMetadata]=useState<ParkingMetadata[]>([]);
  const [data,setData]=useState<RefreshState>({mode:'empty',snapshot:null,error:null});
  const [favorites,setFavorites]=useState<string[]>([]);
  const [settings,setSettings]=useState<Settings>(defaults);
  const [ready,setReady]=useState(false);
  const [initialError,setInitialError]=useState<string|null>(null);
  const [retry,setRetry]=useState(0);
  const [refreshing,setRefreshing]=useState(false);
  const [now,setNow]=useState(new Date());
  const [active,setActive]=useState(AppState.currentState==='active');
  const [position,setPosition]=useState<Coordinate|null>(null);
  const [gpsStatus,setGpsStatus]=useState('Standort ist noch ausgeschaltet');
  const [gpsWorking,setGpsWorking]=useState(false);
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [notice,setNoticeText]=useState('');
  const [transcript,setTranscript]=useState('');
  const [listening,setListening]=useState(false);
  const [searchText,setSearchText]=useState('');
  const repo=useRef<Repo|null>(null);
  const coordinator=useRef<ReturnType<typeof createRefreshCoordinator>|null>(null);
  const controller=useRef<AbortController|null>(null);
  const mounted=useRef(true);
  const speechGeneration=useRef(0);
  const voiceDisabled=useRef(false);
  const dataNotice=useRef<{version:object;generation:number}|null>(null);
  const recognitionPhase=useRef<'idle'|'starting'|'listening'|'stopping'>('idle');
  const recognitionGeneration=useRef(0);
  const gpsSubscription=useRef<Location.LocationSubscription|null>(null);
  const gpsTime=useRef(0);
  const gpsStarting=useRef(false);
  const settingBusy=useRef(false);
  const favoriteBusy=useRef(false);
  const proximity=useMemo(()=>createProximityTracker({enterMeters:180,exitMeters:300,cooldownMs:120000}),[]);
  const state=useRef({data,metadata,settings,favorites,position});
  state.current={data,metadata,settings,favorites,position};

  const freshness=useMemo(()=>{
    const value=data.snapshot?getFreshness(data.snapshot,now):noData;
    if (data.mode==='cached' && value.usable) return {...value,kind:'same-day' as const,label:`Tagescache · ${value.label.replace(/^Aktuell · |^Historischer Cache · /,'')}`};
    return value;
  },[data,now]);

  // Only meaningful freshness transitions invalidate answers, not the 1s clock.
  const answerVersion=useMemo(()=>({kind:freshness.kind,mode:data.mode,snapshot:data.snapshot}),[freshness.kind,data.mode,data.snapshot]);
  const currentAnswerVersion=useRef(answerVersion);
  currentAnswerVersion.current=answerVersion;
  const setNotice=useCallback((value:Parameters<typeof setNoticeText>[0])=>{
    dataNotice.current=null;
    setNoticeText(value);
  },[]);
  useEffect(()=>{
    const previous=dataNotice.current;
    if(previous && previous.version!==answerVersion){
      setNotice('');
      if(previous.generation===speechGeneration.current){
        ++speechGeneration.current;
        void Speech.stop().catch(()=>{});
      }
    }
  },[answerVersion,setNotice]);

  const report=useCallback((text:string,withSpeech=false)=>{
    if (!mounted.current || AppState.currentState!=='active') return;
    const generation=++speechGeneration.current;
    setNotice(text);
    // App's "Ansage anzeigen", proximity and voice answers all use true.
    if(withSpeech)dataNotice.current={version:currentAnswerVersion.current,generation};
    if (Platform.OS==='android') ToastAndroid.show(text,ToastAndroid.LONG);
    const current=()=>mounted.current && AppState.currentState==='active' && state.current.settings.voiceEnabled && !voiceDisabled.current && generation===speechGeneration.current;
    if (withSpeech && current()) {
      void (async()=>{
        try {
          await Speech.stop();
          if(current())Speech.speak(text,{language:'de-DE',rate:0.94,onError:()=>{if(current())setNotice('Sprachausgabe nicht verfügbar. Text bleibt sichtbar.');}});
        } catch {if(current())setNotice('Sprachausgabe nicht verfügbar. Text bleibt sichtbar.');}
      })();
    }
  },[setNotice]);

  useEffect(()=>{
    mounted.current=true;
    const timer=setInterval(()=>setNow(new Date()),1000);
    const subscription=AppState.addEventListener('change',(next)=>{
      setActive(next==='active');setNow(new Date());
      if(next!=='active') {
        ++speechGeneration.current;
        ++recognitionGeneration.current;recognitionPhase.current='idle';
        controller.current?.abort();gpsSubscription.current?.remove();gpsSubscription.current=null;gpsTime.current=0;
        setPosition(null);setGpsStatus('Standort pausiert · zum Fortsetzen Standort drücken');
        ExpoSpeechRecognitionModule.abort();setListening(false);void Speech.stop().catch(()=>{});
      }
    });
    return ()=>{mounted.current=false;++speechGeneration.current;++recognitionGeneration.current;recognitionPhase.current='idle';clearInterval(timer);subscription.remove();controller.current?.abort();gpsSubscription.current?.remove();ExpoSpeechRecognitionModule.abort();void Speech.stop().catch(()=>{});};
  },[]);

  useEffect(()=>{
    let cancelled=false;
    setInitialError(null);
    void (async()=>{
      const db=await SQLite.openDatabaseAsync('parken-amberg.db');
      const storage=createRepository(db);
      await storage.initialize(seed as ParkingMetadata[]);
      const [parks,ids,prefs,snapshot]=await Promise.all([storage.getMetadata(),storage.getFavorites(),storage.getSettings(),storage.getSnapshot()]);
      if(cancelled)return;
      repo.current=storage;coordinator.current=createRefreshCoordinator(storage);
      setMetadata(parks);setFavorites(ids);setSettings(prefs);
      setData({mode:snapshot?'cached':'empty',snapshot,error:null});setReady(true);
    })().catch((error:unknown)=>{if(!cancelled)setInitialError(`Datenbank konnte nicht geöffnet werden: ${error instanceof Error?error.message:String(error)}`);});
    return ()=>{cancelled=true;};
  },[retry]);

  const refresh=useCallback(async()=>{
    if (!coordinator.current || AppState.currentState!=='active') return;
    const abort=controller.current??new AbortController();controller.current=abort;
    setRefreshing(true);
    try {
      const result=await coordinator.current.refresh(abort.signal);
      if(mounted.current&&!abort.signal.aborted){setData(result);setNow(new Date());}
    } catch(error) {
      if(mounted.current&&!abort.signal.aborted)report(`Aktualisierung fehlgeschlagen: ${String(error)}`);
    } finally {
      if(controller.current===abort)controller.current=null;
      if(mounted.current)setRefreshing(false);
    }
  },[report]);
  useEffect(()=>{
    if(!ready||!active)return;
    void refresh();
    const timer=setInterval(()=>void refresh(),60000);
    return ()=>{clearInterval(timer);controller.current?.abort();};
  },[ready,active,refresh]);

  const startGps=useCallback(async()=>{
    if(gpsStarting.current)return;
    gpsStarting.current=true;setGpsWorking(true);
    try {
      gpsSubscription.current?.remove();gpsSubscription.current=null;
      if(!await Location.hasServicesEnabledAsync())throw new Error('Standortdienste sind ausgeschaltet. In Android aktivieren und erneut versuchen.');
      const permission=await Location.requestForegroundPermissionsAsync();
      if(!permission.granted)throw new Error('Standortberechtigung fehlt. In Android-App-Einstellungen erlauben und erneut versuchen.');
      if(!mounted.current||AppState.currentState!=='active')return;
      setGpsStatus('Warte auf Standort …');
      const subscription=await Location.watchPositionAsync({accuracy:Location.Accuracy.High,timeInterval:1500,distanceInterval:5,mayShowUserSettingsDialog:false},(location)=>{
        if(!mounted.current||AppState.currentState!=='active')return;
        if(!Number.isFinite(location.coords.longitude)||!Number.isFinite(location.coords.latitude)||Date.now()-location.timestamp>60000)return;
        if(location.coords.accuracy!==null&&location.coords.accuracy>100){setGpsStatus('Standort zu ungenau · warte auf GPS');return;}
        const point:Coordinate=[location.coords.longitude,location.coords.latitude];
        gpsTime.current=Date.now();setPosition(point);setGpsStatus(`Standort aktiv · ${Math.round(location.coords.accuracy??0)} m Genauigkeit`);
        const current=state.current;
        if(!current.settings.proximityEnabled)return;
        const candidates=current.settings.favoritesOnly?current.metadata.filter(p=>current.favorites.includes(p.id)):current.metadata;
        const ids=proximity.update(point,candidates,Date.now());
        if(!ids.length)return;
        const source=current.data.snapshot;
        const time=source?getFreshness(source):noData;
        const historical=current.data.mode==='cached'&&time.usable?{...time,kind:'same-day' as const,label:`Tagescache · ${time.label}`}:time;
        const messages=ids.map(id=>{
          const meta=current.metadata.find(p=>p.id===id)!;
          const live=source?.carParks.find(p=>p.id===id);
          return live?formatAnnouncement(live,historical,meta.priceText):`${meta.name}. Keine gültigen Belegungsdaten. Preisangabe: ${meta.priceText}`;
        });
        report(messages.join(' '),true);
      });
      if(!mounted.current||AppState.currentState!=='active')subscription.remove();else gpsSubscription.current=subscription;
    } catch(error) {if(mounted.current){setGpsStatus(error instanceof Error?error.message:String(error));setPosition(null);gpsTime.current=0;}}
    finally {gpsStarting.current=false;if(mounted.current)setGpsWorking(false);}
  },[proximity,report]);

  useEffect(()=>{
    if(position&&Date.now()-gpsTime.current>60000){setPosition(null);setGpsStatus('Standort ist veraltet · Standort erneut starten');}
  },[now,position]);

  const chooseNearest=useCallback(()=>{
    const current=state.current;
    if(!current.position||Date.now()-gpsTime.current>60000){report('Für das nächste Parkhaus bitte zuerst den Standort starten.');return null;}
    const parks=current.settings.favoritesOnly?current.metadata.filter(p=>current.favorites.includes(p.id)):current.metadata;
    const park=nearestPark(current.position,parks);
    if(!park){report('Kein Parkhaus mit geprüfter Position in dieser Auswahl.');return null;}
    setSelectedId(park.id);
    const meters=Math.round(distanceMeters(current.position,park.coordinate!));
    report(`${park.name} ist am nächsten: etwa ${meters} Meter Luftlinie. Die Entfernung ist keine Fahrstrecke.`,true);
    return park;
  },[report]);

  const handleVoice=useCallback((text:string)=>{
    setTranscript(text);
    const intent=parseVoiceIntent(text);
    if(intent==='nearest'){chooseNearest();return;}
    const current=state.current;
    const time=current.data.snapshot?getFreshness(current.data.snapshot):noData;
    const cached=current.data.mode==='cached'&&time.usable?{...time,kind:'same-day' as const,label:`Tagescache · ${time.label}`}:time;
    report(answerVoiceQuery(intent,current.data.snapshot?.carParks??[],cached,current.favorites),true);
  },[chooseNearest,report]);
  useSpeechRecognitionEvent('result',(event)=>{
    const text=event.results[0]?.transcript??'';
    setTranscript(text);if(event.isFinal&&text)handleVoice(text);
  });
  useSpeechRecognitionEvent('end',()=>{++recognitionGeneration.current;recognitionPhase.current='idle';if(mounted.current)setListening(false);});
  useSpeechRecognitionEvent('error',(event)=>{++recognitionGeneration.current;recognitionPhase.current='idle';if(mounted.current)setListening(false);report(`Spracherkennung: ${event.message}. Du kannst die Anfrage auch eintippen.`);});
  const listen=useCallback(async()=>{
    if(!mounted.current||AppState.currentState!=='active')return;
    if(recognitionPhase.current==='listening'){
      recognitionPhase.current='stopping';
      try {ExpoSpeechRecognitionModule.stop();}
      catch(error){++recognitionGeneration.current;recognitionPhase.current='idle';setListening(false);report(`${String(error)}. Die Texteingabe bleibt verfügbar.`);}
      return;
    }
    if(recognitionPhase.current!=='idle')return;
    recognitionPhase.current='starting';
    const generation=++recognitionGeneration.current;
    const current=()=>mounted.current && AppState.currentState==='active' && generation===recognitionGeneration.current;
    try {
      if(!ExpoSpeechRecognitionModule.isRecognitionAvailable())throw new Error('Kein Spracherkennungsdienst installiert');
      // Bereits erteilte Rechte nur abfragen: erneutes request kann auf Android
      // eine Activity öffnen und damit unseren Hintergrund-Abbruch auslösen.
      let permission=await ExpoSpeechRecognitionModule.getPermissionsAsync();
      if(!current())return;
      if(!permission.granted)permission=await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if(!current())return;
      if(!permission.granted)throw new Error('Mikrofonberechtigung verweigert');
      await Speech.stop();
      if(!current())return;
      setTranscript('');setListening(true);recognitionPhase.current='listening';
      ExpoSpeechRecognitionModule.start({lang:'de-DE',interimResults:true,continuous:false});
    } catch(error){if(current()){recognitionPhase.current='idle';setListening(false);report(`${String(error)}. Die Texteingabe bleibt verfügbar.`);}}
  },[report]);

  const toggleFavorite=useCallback(async(id:string)=>{
    if(!repo.current||favoriteBusy.current)return;
    favoriteBusy.current=true;
    try {
      const enabled=!state.current.favorites.includes(id);
      await repo.current.setFavorite(id,enabled);
      if(mounted.current)setFavorites(await repo.current.getFavorites());
    }catch(error){report(`Favorit konnte nicht gespeichert werden: ${String(error)}`);}finally{favoriteBusy.current=false;}
  },[report]);
  const updateSettings=useCallback(async(patch:Partial<Settings>)=>{
    if(!repo.current||settingBusy.current)return;
    settingBusy.current=true;
    try {
      const next={...state.current.settings,...patch};
      if(!next.voiceEnabled){voiceDisabled.current=true;++speechGeneration.current;await Speech.stop().catch(()=>{});}
      await repo.current.saveSettings(next);
      voiceDisabled.current=!next.voiceEnabled;
      if(mounted.current)setSettings(next);
      if(patch.proximityEnabled!==undefined||patch.favoritesOnly!==undefined)proximity.reset();
    }catch(error){voiceDisabled.current=!state.current.settings.voiceEnabled;report(`Einstellung konnte nicht gespeichert werden: ${String(error)}`);}finally{settingBusy.current=false;}
  },[proximity,report]);

  return {metadata,data,freshness,favorites,settings,ready,initialError,retry:()=>setRetry(n=>n+1),refreshing,refresh,position,gpsStatus,gpsWorking,startGps,selectedId,setSelectedId,notice,setNotice,transcript,listening,listen,searchText,setSearchText,handleVoice,chooseNearest,toggleFavorite,updateSettings,report};
}
