let qs = "";
let exports = {};
let swSelf = self;
let config = {"enableSmallerBundle":false,"extendedLogging":false};
var WSB;
(function (WSB) {
    class Flag {
        constructor() {
            this.promise = new Promise(resolve => this.signal = resolve);
        }
    }
    WSB.Flag = Flag;
    class Mutex {
        constructor() {
            this.flags = [];
            this.locked = false;
        }
        /** Locks the mutex or waits until it can be locked if it is already locked */
        lock() {
            // javascript is single threaded, so we can consider this whole block atomic.
            if (this.locked) {
                const flag = new Flag();
                this.flags.push(flag);
                return flag.promise;
            }
            else {
                this.locked = true;
                return Promise.resolve();
            }
        }
        /** Releases the lock allowing other protected blocks to execute */
        release() {
            if (this.flags.length > 0) {
                // remove the first in the array and signal it
                const flag = this.flags.shift();
                flag.signal();
            }
            else {
                this.locked = false;
            }
        }
        /** gets if the mutex is locked */
        isLocked() {
            return this.locked;
        }
    }
    WSB.Mutex = Mutex;
})(WSB || (WSB = {}));
;1;
;/// <reference lib="webworker" />
/// <reference path="ServiceWorkerConstants.d.ts" />
/// <reference path="ServiceWorkerLogging.ts" />
/// <reference path="../Lock/MutexLock.ts" />
//https://w3c.github.io/ServiceWorker/
var WSBServiceWorker;
(function (WSBServiceWorker) {
    // limit the server response size in case it responds with an html file
    const LogServerResponseMaxLength = 500;
    function getImpression() {
        return WSBServiceWorker.Impression ? new WSBServiceWorker.Impression() : undefined;
    }
    WSBServiceWorker.queryString = qs;
    //db names
    WSBServiceWorker.databaseName = "serviceWorker";
    WSBServiceWorker.stateStore = "state";
    WSBServiceWorker.latestVersionKey = "latestVersion";
    WSBServiceWorker.fallbackStateKey = "fbState";
    WSBServiceWorker.lkgCandidateKey = "lkgCandidate";
    WSBServiceWorker.nextCacheNameKey = "nc";
    WSBServiceWorker.currentCacheNameKey = "cc";
    WSBServiceWorker.lkgCacheNameKey = "lkg";
    WSBServiceWorker.muidKey = "muid";
    WSBServiceWorker.appHeadersKey = "ahk";
    WSBServiceWorker.langKey = "lang";
    /** if the service worker has been initialized */
    WSBServiceWorker.initialized = false;
    /** the latest version that we've successfully downloaded. this is not necessarily the version of the current cache */
    WSBServiceWorker.latestVersion = "";
    /** the current state of fallback we're in */
    WSBServiceWorker.fallbackState = 0 /* FallbackState.None */;
    /** is the current cache a candidate for LKG? */
    WSBServiceWorker.isCurrentCacheLkgCandidate = false;
    // we can't delay other functions to update the bundle so we need to keep the cache from being updated
    // while wsb is reloading and prevent multiple updates
    // The page will fallback if it takes more than about 13 seconds, so we should wait at least that long
    WSBServiceWorker.bundleLockSafeTime = 20000;
    WSBServiceWorker.updating = false;
    WSBServiceWorker.bundleLock = new WSB.Mutex();
    let bundleFetchImpression;
    async function deleteCacheIfExists(cacheName) {
        if (cacheName) {
            await caches.delete(cacheName);
        }
    }
    WSBServiceWorker.deleteCacheIfExists = deleteCacheIfExists;
    /** initializes the service worker if it hasn't already been done */
    async function initializeServiceWorker() {
        var _a;
        if (WSBServiceWorker.initialized) {
            return;
        }
        const loadImp = getImpression();
        try {
            // initialize the indexed DB
            let dbOpen = indexedDB.open(WSBServiceWorker.databaseName);
            dbOpen.onupgradeneeded = async (ev) => {
                dbOpen.result.createObjectStore(WSBServiceWorker.stateStore);
            };
            WSBServiceWorker.db = await promisifyIDB(dbOpen);
            //initialize the state of the service worker
            WSBServiceWorker.latestVersion = await WSBServiceWorker.idbGet(WSBServiceWorker.stateStore, WSBServiceWorker.latestVersionKey);
            WSBServiceWorker.fallbackState = (_a = await WSBServiceWorker.idbGet(WSBServiceWorker.stateStore, WSBServiceWorker.fallbackStateKey)) !== null && _a !== void 0 ? _a : 0 /* FallbackState.None */;
            WSBServiceWorker.isCurrentCacheLkgCandidate = await WSBServiceWorker.idbGet(WSBServiceWorker.stateStore, WSBServiceWorker.lkgCandidateKey);
            WSBServiceWorker.currentCacheName = await WSBServiceWorker.idbGet(WSBServiceWorker.stateStore, WSBServiceWorker.currentCacheNameKey);
            WSBServiceWorker.nextCacheName = await WSBServiceWorker.idbGet(WSBServiceWorker.stateStore, WSBServiceWorker.nextCacheNameKey);
            WSBServiceWorker.lkgCacheName = await WSBServiceWorker.idbGet(WSBServiceWorker.stateStore, WSBServiceWorker.lkgCacheNameKey);
            if (WSBServiceWorker.Log) {
                WSBServiceWorker.Log.muid = await WSBServiceWorker.idbGet(WSBServiceWorker.stateStore, WSBServiceWorker.muidKey);
            }
            WSBServiceWorker.appHeaders = await WSBServiceWorker.idbGet(WSBServiceWorker.stateStore, WSBServiceWorker.appHeadersKey);
            if (config.enableSmallerBundle) {
                WSBServiceWorker.currLang = await WSBServiceWorker.idbGet(WSBServiceWorker.stateStore, WSBServiceWorker.langKey);
            }
            WSBServiceWorker.initialized = true;
        }
        catch (err) {
            loadImp === null || loadImp === void 0 ? void 0 : loadImp.logError(err);
            throw err;
        }
        WSBServiceWorker.Log === null || WSBServiceWorker.Log === void 0 ? void 0 : WSBServiceWorker.Log.finalizeImpression(loadImp);
    }
    WSBServiceWorker.initializeServiceWorker = initializeServiceWorker;
    /**
     * converts an IDBRequest into a promise
     * @param request the request to convert
     */
    function promisifyIDB(request) {
        return new Promise((resolve, reject) => {
            request.onsuccess = () => {
                resolve(request.result);
            };
            request.onerror = () => {
                reject(request.error);
            };
        });
    }
    WSBServiceWorker.promisifyIDB = promisifyIDB;
    /**
     * gets an item from the store
     * @param storeName the name of the store to look in
     * @param key the key of the item to get
     */
    WSBServiceWorker.idbGet = (storeName, key) => {
        let transaction = WSBServiceWorker.db.transaction(storeName, "readonly");
        let store = transaction.objectStore(storeName);
        return promisifyIDB(store.get(key));
    };
    /**
     * sets an item in the store to the given value
     * @param storeName the name of the store to look in
     * @param key the key of the item to set
     * @param value the value to set the item to
     */
    WSBServiceWorker.idbSet = (storeName, key, value) => {
        let transaction = WSBServiceWorker.db.transaction(storeName, "readwrite");
        let store = transaction.objectStore(storeName);
        return promisifyIDB(store.put(value, key));
    };
    async function setLKGCacheName(name) {
        WSBServiceWorker.lkgCacheName = name;
        await WSBServiceWorker.idbSet(WSBServiceWorker.stateStore, WSBServiceWorker.lkgCacheNameKey, WSBServiceWorker.lkgCacheName);
    }
    WSBServiceWorker.setLKGCacheName = setLKGCacheName;
    async function setCurrentCacheName(name) {
        WSBServiceWorker.currentCacheName = name;
        await WSBServiceWorker.idbSet(WSBServiceWorker.stateStore, WSBServiceWorker.currentCacheNameKey, WSBServiceWorker.currentCacheName);
    }
    WSBServiceWorker.setCurrentCacheName = setCurrentCacheName;
    async function setNextCacheName(name) {
        WSBServiceWorker.nextCacheName = name;
        await WSBServiceWorker.idbSet(WSBServiceWorker.stateStore, WSBServiceWorker.nextCacheNameKey, WSBServiceWorker.nextCacheName);
    }
    WSBServiceWorker.setNextCacheName = setNextCacheName;
    async function setCurrLang(lang) {
        WSBServiceWorker.currLang = lang;
        await WSBServiceWorker.idbSet(WSBServiceWorker.stateStore, WSBServiceWorker.langKey, WSBServiceWorker.currLang);
    }
    WSBServiceWorker.setCurrLang = setCurrLang;
    /**
     * Send a message to all clients
     * @param message the message to send
     * @param additionalData any additional data to pass with the message
     */
    // The syntax of this declaration makes it so we can type check addtional data.
    // Including having additional data when it's not needed or not having it when it is.
    async function postClientMessage(message, ...additionalData) {
        let clients = await swSelf.clients.matchAll();
        for (let client of clients) {
            client.postMessage(Object.assign({ message }, ...additionalData));
        }
    }
    WSBServiceWorker.postClientMessage = postClientMessage;
    async function setLkgCandidate(isCandidate) {
        WSBServiceWorker.isCurrentCacheLkgCandidate = isCandidate;
        await WSBServiceWorker.idbSet(WSBServiceWorker.stateStore, WSBServiceWorker.lkgCandidateKey, isCandidate);
    }
    WSBServiceWorker.setLkgCandidate = setLkgCandidate;
    /** Tries to download the next version of the bundle from Bing */
    async function updateBundle(impression) {
        // don't try updating if we're already updating
        if (WSBServiceWorker.updating) {
            return;
        }
        try {
            WSBServiceWorker.updating = true;
            impression === null || impression === void 0 ? void 0 : impression.logPerfEvent("us" /* PerfEventName.UpdateStart */);
            let headers = new Headers();
            // add the app headers
            if (WSBServiceWorker.appHeaders) {
                for (const key in WSBServiceWorker.appHeaders) {
                    if (typeof WSBServiceWorker.appHeaders[key] !== "string") {
                        continue;
                    }
                    headers.set(key, WSBServiceWorker.appHeaders[key]);
                }
            }
            headers.set("Accept", "application/json");
            let response = await fetch("/manifest/threshold.appcache" + WSBServiceWorker.queryString, { headers });
            impression === null || impression === void 0 ? void 0 : impression.logPerfEvent("um" /* PerfEventName.UpdateManifestFetched */);
            // if the server gave us a manifest to parse, parse it and then try to download the files if it's newer
            if (response.ok) {
                headers.set("Accept", "*/*");
                let manifest = await response.json();
                // check that we haven't downloaded this version before.
                // the normal logic can break if the manifest is the same as lkg
                if (manifest.versionHash != WSBServiceWorker.latestVersion && manifest.versionHash != WSBServiceWorker.lkgCacheName) {
                    await downloadAndApplyNewVersion(manifest, headers);
                    if (config.extendedLogging) {
                        impression.log("UpdateSuccess", { mv: manifest.versionHash });
                        impression.logPerfEvent("ud" /* PerfEventName.UpdateBundleDownloaded */);
                    }
                }
                else if (WSBServiceWorker.lkgCacheName && manifest.versionHash == WSBServiceWorker.lkgCacheName) {
                    if (config.extendedLogging) {
                        impression.log("Rollback", { lc: WSBServiceWorker.lkgCacheName, cc: WSBServiceWorker.currentCacheName });
                    }
                    await rollbackVersion();
                }
                impression === null || impression === void 0 ? void 0 : impression.logPerfEvent("ue" /* PerfEventName.UpdateEnd */);
            }
            // if the response was not ok and not 304 (Not modified) log an error
            else if (response.status != 304) {
                impression === null || impression === void 0 ? void 0 : impression.logError(`failed to update manifest. server returned with ${response.status}: ${(await response.text()).substring(0, LogServerResponseMaxLength)}`);
            }
        }
        catch (ex) {
            impression === null || impression === void 0 ? void 0 : impression.logError(`Bundle Update failed: ${ex}`);
        }
        finally {
            WSBServiceWorker.updating = false;
        }
    }
    WSBServiceWorker.updateBundle = updateBundle;
    async function rollbackVersion() {
        // we can end up with latest being the same as lkg from a variety of things
        // including but not limited to a deployment rollback
        // we can discard any existing next cache as it's now old
        await deleteCacheIfExists(WSBServiceWorker.nextCacheName);
        await setNextCacheName();
        // the best we can do is move LKG back to current.
        await WSBServiceWorker.bundleLock.lock();
        try {
            const deleteCache = WSBServiceWorker.currentCacheName;
            await setCurrentCacheName(WSBServiceWorker.lkgCacheName);
            await setLKGCacheName();
            postClientMessage("ua" /* ClientMessageType.UpdateApplied */);
            // it was already LKG. put it back when we're done
            await setLkgCandidate(true);
            await deleteCacheIfExists(deleteCache);
        }
        finally {
            WSBServiceWorker.bundleLock.release();
        }
    }
    WSBServiceWorker.rollbackVersion = rollbackVersion;
    async function downloadAndApplyNewVersion(manifest, headers) {
        // we can discard any existing next cache as it's now old
        await deleteCacheIfExists(WSBServiceWorker.nextCacheName);
        // create a new nextCache
        await setNextCacheName(manifest.versionHash);
        let cache = await caches.open(WSBServiceWorker.nextCacheName);
        let requests = [];
        for (let file of manifest.files) {
            if (file.match(/\/(AS\/.*|WS)\/Init/i)) {
                requests.push(new Request(file, { headers }));
            }
            else {
                requests.push(new Request(file));
            }
        }
        // in the event that any file fails to download, cache.addAll will reject the promise, throwing an error
        await cache.addAll(requests);
        WSBServiceWorker.latestVersion = manifest.versionHash;
        await WSBServiceWorker.bundleLock.lock();
        try {
            let deleteCacheName;
            // set LKG if we can/should
            // delete old lkg if its being replace or current if lkg isn't being replaced
            if (WSBServiceWorker.fallbackState == 0 /* FallbackState.None */ && WSBServiceWorker.isCurrentCacheLkgCandidate && await caches.has(WSBServiceWorker.currentCacheName)) {
                deleteCacheName = WSBServiceWorker.lkgCacheName;
                await setLKGCacheName(WSBServiceWorker.currentCacheName);
            }
            else {
                deleteCacheName = WSBServiceWorker.currentCacheName;
            }
            // make the next cache the current one and set the nextCache to none
            await setCurrentCacheName(WSBServiceWorker.nextCacheName);
            await setNextCacheName();
            await setLkgCandidate(false);
            if (WSBServiceWorker.fallbackState != 0 /* FallbackState.None */) {
                await setFallbackState(0 /* FallbackState.None */);
            }
            postClientMessage("ua" /* ClientMessageType.UpdateApplied */);
            await deleteCacheIfExists(deleteCacheName);
        }
        finally {
            WSBServiceWorker.bundleLock.release();
        }
        // set the latest version in the store, but we don't need to wait for it complete
        WSBServiceWorker.idbSet(WSBServiceWorker.stateStore, WSBServiceWorker.latestVersionKey, WSBServiceWorker.latestVersion);
    }
    WSBServiceWorker.downloadAndApplyNewVersion = downloadAndApplyNewVersion;
    async function setFallbackState(state) {
        WSBServiceWorker.fallbackState = state;
        await WSBServiceWorker.idbSet(WSBServiceWorker.stateStore, WSBServiceWorker.fallbackStateKey, state);
    }
    WSBServiceWorker.setFallbackState = setFallbackState;
    /** make the service worker server a fallback bundle */
    async function fallback(impression) {
        // even though we know the current version is broken, we shouldn't clear it
        // so that if the client reloads before a newer version is available we can
        // fallback faster since we don't have to download anything.
        // if we're falling back this is no longer a fallback candidate.
        await setLkgCandidate(false);
        // if we haven't yet fallen back and we have an LKG, use that
        if (WSBServiceWorker.fallbackState == 0 /* FallbackState.None */ && await caches.has(WSBServiceWorker.lkgCacheName)) {
            await setFallbackState(1 /* FallbackState.LKG */);
            postClientMessage("ua" /* ClientMessageType.UpdateApplied */);
            if (config.extendedLogging) {
                impression.log("Fallback", { s: "LKG" });
            }
        }
        else {
            await setFallbackState(2 /* FallbackState.Bundle */);
            postClientMessage("fb" /* ClientMessageType.FallbackToPrePopulatedBundle */);
            if (config.extendedLogging) {
                impression.log("Fallback", { s: "BDL" });
            }
        }
    }
    WSBServiceWorker.fallback = fallback;
    async function setAppHeaders(headers, impression) {
        WSBServiceWorker.appHeaders = headers;
        if (config.enableSmallerBundle) {
            // Fetch language tag from the new headers
            let newLang = headers["Accept-language"];
            if (newLang && !WSBServiceWorker.currLang) {
                await setCurrLang(newLang);
            }
            else if (newLang && WSBServiceWorker.currLang && newLang != WSBServiceWorker.currLang) {
                // If it's different from lang key, that means the language is switched
                // we need to remove all the old caches
                clearAllCache();
                impression === null || impression === void 0 ? void 0 : impression.logError(`Language switched to ${newLang}`);
            }
        }
        await WSBServiceWorker.idbSet(WSBServiceWorker.stateStore, WSBServiceWorker.appHeadersKey, headers);
    }
    WSBServiceWorker.setAppHeaders = setAppHeaders;
    ///////////////////////////////////////////////////////////////////////////
    // Service worker events
    ///////////////////////////////////////////////////////////////////////////
    /** Called when a service worker is downloaded and loaded */
    async function onInstall() {
        // with the change to new cache names we need to make sure the old ones are gone
        // this is only run once just before first time this service worker is activated
        await caches.delete("cc");
        await caches.delete("nc");
        await caches.delete("lkg");
    }
    WSBServiceWorker.onInstall = onInstall;
    /**
     * Called when a service worker becomes active
     * note: this is only called after it takes over for another service worker,
     * not on startup
     */
    async function onActivate() {
        // the old page will not have a service worker attached if we don't claim it
        swSelf.clients.claim();
        await initializeServiceWorker();
    }
    WSBServiceWorker.onActivate = onActivate;
    /**
     *  called when the webpage makes a web request
     * @param request the web request
     */
    async function onFetch(request) {
        if (request.url.toLowerCase().includes("/init")) {
            if (bundleFetchImpression) {
                WSBServiceWorker.Log === null || WSBServiceWorker.Log === void 0 ? void 0 : WSBServiceWorker.Log.finalizeImpression(bundleFetchImpression);
            }
            bundleFetchImpression = getImpression();
            // only check on init so we don't check for an update for every file in the bundle
            if (WSBServiceWorker.fallbackState == 2 /* FallbackState.Bundle */) {
                // if we've fallen back to the bundle, that means that both lkg (if it exists) and current don't work
                // check if there's a new version and decide what to do once we know if there is or not
                await updateBundle(bundleFetchImpression);
                // If no new version is available there isn't a whole lot we can do since it's likely that the page hasn't been loaded yet
                // so we can't ask the client to navigate to the bundle. The only course of action is to let the bad bundle continue to load
                // until it fallsback itself
            }
            else {
                if (WSBServiceWorker.bundleFetchLockTimer) {
                    //reset the timer
                    clearTimeout(WSBServiceWorker.bundleFetchLockTimer);
                }
                else {
                    // lock the bundleLock so that bundle updates won't happen
                    // this also will wait for an ongoing bundle update to finish before letting the fetch go through
                    await WSBServiceWorker.bundleLock.lock();
                }
                WSBServiceWorker.bundleFetchLockTimer = setTimeout(() => {
                    WSBServiceWorker.bundleLock.release();
                    WSBServiceWorker.bundleFetchLockTimer = undefined;
                    if (bundleFetchImpression) {
                        WSBServiceWorker.Log === null || WSBServiceWorker.Log === void 0 ? void 0 : WSBServiceWorker.Log.finalizeImpression(bundleFetchImpression);
                        bundleFetchImpression = undefined;
                    }
                }, WSBServiceWorker.bundleLockSafeTime);
            }
            bundleFetchImpression === null || bundleFetchImpression === void 0 ? void 0 : bundleFetchImpression.logPerfEvent("fs" /* PerfEventName.FetchStart */);
        }
        // if we're in a fallback state and there's an lkg try loading that. otherwise try loading the current.
        const cacheName = (WSBServiceWorker.fallbackState != 0 /* FallbackState.None */ && WSBServiceWorker.lkgCacheName && await caches.has(WSBServiceWorker.lkgCacheName)) ?
            WSBServiceWorker.lkgCacheName :
            WSBServiceWorker.currentCacheName;
        // for wsb we can ignore the search (query) string because it'll only change in testing
        // and we need the cached page to properly retrieve the service worker uninstaller
        // we also need to ignore the vary header, as it isn't always present when making offline through the SW
        let response = await caches.match(request, { cacheName, ignoreSearch: true, ignoreVary: true });
        if (!response) {
            try {
                response = await fetch(request);
                // this is to mitigate an issue with the manifest not being correct
                // this is a bandaid and should be removed once the manifest issue is
                // fixed properly
                if (cacheName && (request.url.match(/https?:\/\/[^/]*\/rs/i) ||
                    request.url.match(/https?:\/\/[^/]*\/rb/i) ||
                    request.url.match(/https?:\/\/[^/]*\/rp/i))) {
                    bundleFetchImpression === null || bundleFetchImpression === void 0 ? void 0 : bundleFetchImpression.logError(`A file that should be cached was not: ${request.url}`);
                    const cache = await caches.open(cacheName);
                    cache.add(request);
                    bundleFetchImpression === null || bundleFetchImpression === void 0 ? void 0 : bundleFetchImpression.logPerfEvent("lf" /* PerfEventName.LastFetch */);
                }
            }
            catch (ex) {
                bundleFetchImpression === null || bundleFetchImpression === void 0 ? void 0 : bundleFetchImpression.logError(ex);
            }
        }
        else {
            bundleFetchImpression === null || bundleFetchImpression === void 0 ? void 0 : bundleFetchImpression.logPerfEvent("lf" /* PerfEventName.LastFetch */);
        }
        return response;
    }
    WSBServiceWorker.onFetch = onFetch;
    /**
     * Called when a client requests the service worker to sync something
     * @param tag the tag for the thing to sync
     */
    async function onSync(tag, impression) {
        switch (tag) {
            case "cu" /* SyncTag.ClientUpdate */:
                if (WSBServiceWorker.fallbackState == 0 /* FallbackState.None */) {
                    // if we got this message, wsb has successfully loaded
                    await setLkgCandidate(true);
                }
                // do not block for a bundle update. let it happen async
                updateBundle(impression);
                break;
        }
    }
    WSBServiceWorker.onSync = onSync;
    /**
     * Called when a language switched is detected when bundle reduction on loc resource is enable
     */
    async function clearAllCache() {
        // clear out all the cached bundles
        let currentCaches = await caches.keys();
        for (let name of currentCaches) {
            await caches.delete(name);
        }
        // reset indexedDb versions
        await setLKGCacheName();
        await setCurrentCacheName();
        await setNextCacheName();
    }
    WSBServiceWorker.clearAllCache = clearAllCache;
    /**
     * Called when a client sends a message to the service worker
     * @param ev The message event
     * @param impression The impression for logging during this message event
     */
    async function onMessage(ev, impression) {
        let data = ev.data;
        switch (data.message) {
            case "sy" /* WorkerMessageType.Sync */:
                await onSync(data.tag, impression);
                break;
            case "fb" /* WorkerMessageType.Fallback */:
                await fallback(impression);
                break;
            case "scid" /* WorkerMessageType.SetMuid */:
                if (WSBServiceWorker.Log) {
                    WSBServiceWorker.Log.muid = data.muid;
                }
                await WSBServiceWorker.idbSet(WSBServiceWorker.stateStore, WSBServiceWorker.muidKey, data.muid);
                break;
            case "sah" /* WorkerMessageType.SetAppHeaders */:
                await setAppHeaders(data.headers, impression);
                break;
            case "ls" /* WorkerMessageType.LanguageSwitched */:
                await clearAllCache();
                await updateBundle(impression);
                break;
        }
    }
    WSBServiceWorker.onMessage = onMessage;
    // attach to all the service worker events
    swSelf.addEventListener("install", ev => {
        const imp = getImpression();
        return ev.waitUntil(onInstall()
            .catch(reason => imp === null || imp === void 0 ? void 0 : imp.logError(reason))
            .then(() => WSBServiceWorker.Log === null || WSBServiceWorker.Log === void 0 ? void 0 : WSBServiceWorker.Log.finalizeImpression(imp)));
    });
    swSelf.addEventListener("activate", ev => {
        const imp = getImpression();
        return ev.waitUntil(onActivate()
            .catch(reason => imp === null || imp === void 0 ? void 0 : imp.logError(reason))
            .then(() => WSBServiceWorker.Log === null || WSBServiceWorker.Log === void 0 ? void 0 : WSBServiceWorker.Log.finalizeImpression(imp)));
    });
    swSelf.addEventListener("fetch", ev => ev.respondWith(initializeServiceWorker().then(() => onFetch(ev.request).catch(reason => {
        bundleFetchImpression === null || bundleFetchImpression === void 0 ? void 0 : bundleFetchImpression.logError(reason);
        return null;
    }))));
    // Sync is non standard and not supported by TypeScript. 
    swSelf.addEventListener("sync", ev => ev.waitUntil(initializeServiceWorker().then(async () => {
        const imp = getImpression();
        onSync(ev.tag, imp)
            .catch(reason => imp === null || imp === void 0 ? void 0 : imp.logError(reason))
            .then(() => WSBServiceWorker.Log === null || WSBServiceWorker.Log === void 0 ? void 0 : WSBServiceWorker.Log.finalizeImpression(imp));
    })));
    swSelf.addEventListener("message", ev => ev.waitUntil(initializeServiceWorker().then(async () => {
        const imp = getImpression();
        onMessage(ev, imp)
            .catch(reason => imp === null || imp === void 0 ? void 0 : imp.logError(reason))
            .then(() => WSBServiceWorker.Log === null || WSBServiceWorker.Log === void 0 ? void 0 : WSBServiceWorker.Log.finalizeImpression(imp));
    })));
})(WSBServiceWorker || (WSBServiceWorker = {}));
;