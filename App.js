import React, { useEffect, useRef } from 'react';
import { BackHandler, Linking, StatusBar, StyleSheet } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import source from './appHtml';
import font from './fontData';
import three from './threeData';

// فقط مسیر دو فایل با محتوای همان فایل‌ها جایگزین می‌شود؛ خود HTML اصلی است
const html = source
  .replace('url(vazirmatn.woff2)', () => `url(data:font/woff2;base64,${font})`)
  .replace('<script src="three.min.js"></script>', () => `<script>${three}</script>`);

// همان دامنه‌ای که برای کلید نقشه‌ی نشان ثبت شده
const BASE = 'https://hellobezanberim-spec.github.io/bezanberim/';

// GPS وب را به GPS واقعی گوشی وصل می‌کند
const BRIDGE = `
(function(){
  var q = {}, n = 0;
  window.__gps = function(id, c){
    var f = q[id]; if(!f) return; delete q[id];
    if(c) f[0]({coords:c}); else if(f[1]) f[1]({code:1});
  };
  Object.defineProperty(navigator, 'geolocation', {configurable:true, value:{
    getCurrentPosition: function(ok, fail){
      q[++n] = [ok, fail];
      window.ReactNativeWebView.postMessage(JSON.stringify({type:'gps', id:n}));
    }
  }});
})();
true;`;

export default function App() {
  const web = useRef(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript(
        "if(window.nmClose){window.nmClose()}else if(typeof tab!=='undefined'&&tab!=='home'){go('home')}else{window.ReactNativeWebView.postMessage(JSON.stringify({type:'exit'}))};true;"
      );
      return true;
    });
    return () => sub.remove();
  }, []);

  const onMessage = async (e) => {
    let m;
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.type === 'exit') return BackHandler.exitApp();
    if (m.type !== 'gps') return;
    let coords = null;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') coords = (await Location.getCurrentPositionAsync({})).coords;
    } catch {}
    const data = coords && { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
    web.current?.injectJavaScript(`window.__gps(${Number(m.id)}, ${JSON.stringify(data)});true;`);
  };

  // تماس، پیامک و لینک‌های بیرونی در اپ خود گوشی باز می‌شوند
  const onRequest = ({ url, isTopFrame }) => {
    if (url.startsWith(BASE) || url.startsWith('about:') || url.startsWith('data:') || isTopFrame === false) return true;
    Linking.openURL(url).catch(() => {});
    return false;
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.root}>
        <StatusBar barStyle="light-content" backgroundColor="#050507" />
        <WebView
          ref={web}
          style={s.root}
          source={{ html, baseUrl: BASE }}
          originWhitelist={['*']}
          injectedJavaScriptBeforeContentLoaded={BRIDGE}
          onMessage={onMessage}
          onShouldStartLoadWithRequest={onRequest}
          setSupportMultipleWindows={false}
          domStorageEnabled
          textZoom={100}
          javaScriptEnabled
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({ root: { flex: 1, backgroundColor: '#050507' } });
