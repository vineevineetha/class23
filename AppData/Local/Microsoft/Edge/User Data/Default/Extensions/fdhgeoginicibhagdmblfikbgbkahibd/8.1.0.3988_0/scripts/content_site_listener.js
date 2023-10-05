/*!
 * 
 *     MCAFEE RESTRICTED CONFIDENTIAL
 *     Copyright (c) 2023 McAfee, LLC
 *
 *     The source code contained or described herein and all documents related
 *     to the source code ("Material") are owned by McAfee or its
 *     suppliers or licensors. Title to the Material remains with McAfee
 *     or its suppliers and licensors. The Material contains trade
 *     secrets and proprietary and confidential information of McAfee or its
 *     suppliers and licensors. The Material is protected by worldwide copyright
 *     and trade secret laws and treaty provisions. No part of the Material may
 *     be used, copied, reproduced, modified, published, uploaded, posted,
 *     transmitted, distributed, or disclosed in any way without McAfee's prior
 *     express written permission.
 *
 *     No license under any patent, copyright, trade secret or other intellectual
 *     property right is granted to or conferred upon you by disclosure or
 *     delivery of the Materials, either expressly, by implication, inducement,
 *     estoppel or otherwise. Any license under such intellectual property rights
 *     must be expressed and approved by McAfee in writing.
 *
 */(()=>{"use strict";const t="FOCUS_OR_CREATE_TAB",o="SHOW_SIDEBAR_MAIN",n="PING_CONTENT_SITE_LISTENER",e=0,r=23,s=24,i=0;class a{constructor(t){this.pingCommand=t,this.basePingListener()}basePingListener(t=null){chrome.runtime.onMessage.addListener(((o,n,e)=>{if(n.id!==chrome.runtime.id)return;const{command:r,...s}=o;this.additionalData=s,r===this.pingCommand&&(e({content:!0}),"function"==typeof t&&t())}))}}const c=0,l=0,d=1,m=2,u=3,g=4,F=1,f=2,h=3,E=4,T={BACKGROUND:"BACKGROUND",CONTENT:"CONTENT",TELEMETRY:"TELEMETRY"},w={DEFAULT:"color: #000000; font-weight: normal; font-style:normal; background: #FFFFFF;",BACKGROUND:"color: #8D0DBA; font-weight: bold; background: #FFFFFF;",CONTENT:"color: #F54A26; font-weight: bold; background: #FFFFFF;",TELEMETRY:"color: #147831; font-weight: bold; background: #FFFFFF;"};class p{static log(t,o=null){b(t,F,o)}static error(t,o=null){b(t,f,o)}static warn(t,o=null){b(t,h,o)}static debug(t,o=null){b(t,E,o)}}const b=(t,o,n)=>{const e=c;if(e===l)return;let r="chrome-extension:"===location.protocol?T.BACKGROUND:T.CONTENT;n&&T[n]&&(r=n);const s=new Date,i=o===f?t:`%c[${r} ${s.toLocaleString([],{hour:"2-digit",minute:"2-digit",hour12:!0})}]: %c${t}`,a=w.DEFAULT;let p=w[r];if(p||(p=a),e>=m&&o===f&&console.error(t),e>=d&&o===F&&console.log(i,p,a),e>=u&&o===h){const t="color: #FFA500; font-family: sans-serif; font-weight: bolder; text-shadow: #000 1px 1px;";console.log(`%cWARN - ${i}`,t,p,a)}if(e>=g&&o===E){const t="color: #FF33D7; font-family: sans-serif; font-weight: bolder; text-shadow: #000 1px 1px;";console.log(`%cDEBUG - ${i}`,t,p,a)}},N=async(t,o,n={},e={})=>{try{if(e?.tabId){const{tabId:r,frameId:s}=e;return await A(t,o,n,r,s)}if(e?.broadcast)return chrome.runtime.sendMessage({ipcId:t,command:o,...n}),!0;return await chrome.runtime.sendMessage({ipcId:t,command:o,...n})}catch(t){return p.warn(`Unexpected error when calling command: "${o}", err: ${t.message}`),null}},A=(t,o,n,e,r=null)=>{if(!chrome.tabs)throw new Error('"tabs" permission not set in manifest.');return chrome.tabs.sendMessage(e,{ipcId:t,command:o,...n},{frameId:r})},C=(t,o={},n)=>N("WA",t,o,n);(new class extends a{constructor(){super(n)}main(){window.addEventListener("message",(n=>{if(!n)return;const{data:a}=n;if(!a)return;const{request_type:c,payload:l}=a;if(void 0!==c&&void 0!==l){if(c!==e||l.done||window.postMessage({request_type:i,payload:{done:!0}},n.origin),c===r){const o=chrome.runtime.getURL("html/settings.html");C(t,{url:o})}c===s&&C(o)}}),!1)}}).main()})();
//# sourceMappingURL=../sourceMap/edge/scripts/content_site_listener.js.map