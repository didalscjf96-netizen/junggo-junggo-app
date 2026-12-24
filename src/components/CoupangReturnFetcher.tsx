import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import {
  buildCoupangPartnerUrl,
  buildCoupangReturnSearchUrl,
  type CoupangReturnItem,
} from '@/lib/coupang';

const SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';

const TIMEOUT_MS = 7500;

const EXTRACT_JS = `
(function() {
  if (window.__jjCpDone) return;
  var sent = false;
  function normImg(u) {
    if (!u) return '';
    if (u.indexOf('//') === 0) return 'https:' + u;
    return u;
  }
  function num(s) {
    if (!s) return 0;
    var m = String(s).replace(/[^0-9]/g, '');
    return m ? parseInt(m, 10) : 0;
  }
  function parseGrade(text) {
    if (!text) return '반품';
    var m = text.match(/반품\s*[-·]?\s*(미개봉|최상|상|중)/);
    if (m) return '반품-' + m[1];
    if (/미개봉/.test(text)) return '반품-미개봉';
    if (/최상/.test(text)) return '반품-최상';
    return '반품';
  }
  function extractIds(href) {
    var out = { productId: '', itemId: '', vendorItemId: '' };
    if (!href) return out;
    var pm = href.match(/\/products\/(\d+)/);
    if (pm) out.productId = pm[1];
    var im = href.match(/[?&]itemId=(\d+)/);
    if (im) out.itemId = im[1];
    var vm = href.match(/[?&]vendorItemId=(\d+)/);
    if (vm) out.vendorItemId = vm[1];
    return out;
  }
  function collect() {
    var map = {};
    var results = [];
    function pushItem(it) {
      if (!it || !it.title || !it.price || it.price < 1000) return;
      var key = (it.productId || it.url || it.title) + '_' + (it.itemId || '') + '_' + it.price;
      if (map[key]) return;
      map[key] = 1;
      if (it.originalPrice && it.originalPrice > it.price && !it.discountPct) {
        it.discountPct = Math.round((1 - it.price / it.originalPrice) * 100);
      }
      results.push(it);
    }

    // Strategy 1: JSON-LD
    try {
      var lds = document.querySelectorAll('script[type="application/ld+json"]');
      for (var i = 0; i < lds.length; i++) {
        var j = JSON.parse(lds[i].textContent || '{}');
        var list = j && j.itemListElement ? j.itemListElement : (Array.isArray(j) ? j : []);
        for (var k = 0; k < list.length; k++) {
          var row = list[k] && (list[k].item || list[k]);
          if (!row || !row.name) continue;
          var href = row.url || '';
          var ids = extractIds(href);
          var pr = num(row.offers && (row.offers.price || row.offers.lowPrice));
          if (pr > 0) {
            pushItem({
              title: String(row.name).trim(),
              price: pr,
              grade: parseGrade(row.name),
              image: normImg(Array.isArray(row.image) ? row.image[0] : row.image),
              productId: ids.productId,
              itemId: ids.itemId,
              vendorItemId: ids.vendorItemId,
              url: href,
            });
          }
        }
      }
    } catch (e) {}

    // Strategy 2: DOM selectors
    try {
      var nodes = document.querySelectorAll(
        'li[data-product-id], li.search-product, [class*="ProductUnit"], [class*="search-product"], a[href*="/vm/products/"], a[href*="/vp/products/"]'
      );
      for (var n = 0; n < nodes.length; n++) {
        var el = nodes[n];
        var a = el.tagName === 'A' ? el : el.querySelector('a[href*="/products/"]');
        var href = a ? (a.getAttribute('href') || '') : '';
        if (!href) continue;
        if (href.indexOf('http') !== 0) href = 'https://m.coupang.com' + (href.indexOf('/') === 0 ? href : '/' + href);
        var ids = extractIds(href);
        if (!ids.productId && el.getAttribute('data-product-id')) {
          ids.productId = el.getAttribute('data-product-id') || '';
        }
        var imgEl = el.querySelector('img');
        var img = imgEl ? normImg(imgEl.getAttribute('src') || imgEl.getAttribute('data-img-src') || imgEl.getAttribute('data-src') || '') : '';
        var titleEl = el.querySelector('[class*="name"], [class*="title"], .name, .title, h2, h3');
        var title = (titleEl && titleEl.textContent ? titleEl.textContent : (imgEl && imgEl.getAttribute('alt')) || '').replace(/\s+/g, ' ').trim();
        var priceEl = el.querySelector('[class*="price-value"], [class*="salePrice"], [class*="priceValue"], strong[class*="price"], em.sale strong, strong');
        var price = num(priceEl ? priceEl.textContent : '');
        if (!price) {
          var pm = (el.textContent || '').match(/([0-9]{1,3}(?:,[0-9]{3})+)\s*원/);
          if (pm) price = num(pm[1]);
        }
        var origEl = el.querySelector('del, [class*="base-price"], [class*="originPrice"], [class*="basePrice"]');
        var origPrice = num(origEl ? origEl.textContent : '');
        var pctEl = el.querySelector('[class*="discount"], [class*="instant-discount"]');
        var pctMatch = (pctEl ? pctEl.textContent : '').match(/(\d{1,2})%/);
        var discountPct = pctMatch ? parseInt(pctMatch[1], 10) : 0;
        var fullText = (el.textContent || '').replace(/\s+/g, ' ');
        pushItem({
          title: title,
          price: price,
          originalPrice: origPrice > price ? origPrice : 0,
          discountPct: discountPct || 0,
          grade: parseGrade(fullText),
          image: img,
          productId: ids.productId,
          itemId: ids.itemId,
          vendorItemId: ids.vendorItemId,
          url: href,
        });
        if (results.length >= 24) break;
      }
    } catch (e) {}

    return results;
  }

  function trySend(finalAttempt) {
    if (sent) return;
    var items = collect();
    if (items.length > 0 || finalAttempt) {
      sent = true;
      window.__jjCpDone = true;
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'coupang_return_items', items: items }));
      }
    }
  }

  setTimeout(function() { trySend(false); }, 900);
  setTimeout(function() { trySend(false); }, 2200);
  setTimeout(function() { trySend(true); }, 3800);
})();
true;
`;

export interface CoupangReturnFetcherProps {
  active: boolean;
  query: string;
  onResult: (items: CoupangReturnItem[], reason: 'ok' | 'empty' | 'timeout' | 'error') => void;
}

export function CoupangReturnFetcher({ active, query, onResult }: CoupangReturnFetcherProps) {
  const doneRef = useRef(false);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const url = useMemo(() => buildCoupangReturnSearchUrl(query), [query]);

  useEffect(() => {
    if (!active || !query.trim()) return;
    doneRef.current = false;
    const timer = setTimeout(() => {
      if (!doneRef.current) {
        doneRef.current = true;
        onResultRef.current([], 'timeout');
      }
    }, TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [active, query, url]);

  if (!active || !query.trim()) return null;

  const handleMessage = (e: WebViewMessageEvent) => {
    if (doneRef.current) return;
    try {
      const payload = JSON.parse(e.nativeEvent.data || '{}');
      if (payload.type !== 'coupang_return_items') return;
      doneRef.current = true;
      const raw: any[] = Array.isArray(payload.items) ? payload.items : [];
      const items: CoupangReturnItem[] = raw
        .filter((r) => r && typeof r.title === 'string' && typeof r.price === 'number' && r.price > 0)
        .map((r, idx) => {
          const productId = r.productId ? String(r.productId) : undefined;
          const itemId = r.itemId ? String(r.itemId) : undefined;
          const vendorItemId = r.vendorItemId ? String(r.vendorItemId) : undefined;
          return {
            id: (productId || 'cp') + '-' + (itemId || idx),
            title: String(r.title).trim(),
            price: Math.round(r.price),
            originalPrice: r.originalPrice && r.originalPrice > r.price ? Math.round(r.originalPrice) : undefined,
            discountPct: r.discountPct && r.discountPct > 0 ? Math.round(r.discountPct) : undefined,
            grade: typeof r.grade === 'string' && r.grade ? r.grade : '반품',
            image: typeof r.image === 'string' && r.image.startsWith('http') ? r.image : undefined,
            productId,
            itemId,
            vendorItemId,
            url: typeof r.url === 'string' ? r.url : url,
            partnerUrl: buildCoupangPartnerUrl({ productId, itemId, vendorItemId }),
          };
        })
        .sort((a, b) => a.price - b.price);

      onResultRef.current(items, items.length > 0 ? 'ok' : 'empty');
    } catch {
      doneRef.current = true;
      onResultRef.current([], 'error');
    }
  };

  return (
    <View style={s.hidden} pointerEvents="none">
      <WebView
        key={url}
        source={{ uri: url }}
        userAgent={SAFARI_UA}
        javaScriptEnabled
        domStorageEnabled
        injectedJavaScript={EXTRACT_JS}
        onMessage={handleMessage}
        onError={() => {
          if (!doneRef.current) {
            doneRef.current = true;
            onResultRef.current([], 'error');
          }
        }}
        onHttpError={() => {
          if (!doneRef.current) {
            doneRef.current = true;
            onResultRef.current([], 'error');
          }
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0.01,
    top: -10,
    left: -10,
    overflow: 'hidden',
  },
});
