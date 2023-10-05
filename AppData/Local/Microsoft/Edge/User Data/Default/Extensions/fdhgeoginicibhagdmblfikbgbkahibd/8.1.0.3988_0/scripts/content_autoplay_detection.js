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
 */(()=>{"use strict";class t{constructor(t){this.pingCommand=t,this.basePingListener()}basePingListener(t=null){chrome.runtime.onMessage.addListener(((e,o,n)=>{if(o.id!==chrome.runtime.id)return;const{command:i,...s}=e;this.additionalData=s,i===this.pingCommand&&(n({content:!0}),"function"==typeof t&&t())}))}}class e{constructor(){this.observer=null,this.clientNotified=!1,this.autoplayDetectedFn=null}_recursiveProcess(t){for(let e=0;e<t.childNodes.length;++e){if(this.clientNotified)return;this._recursiveProcess(t.childNodes[e])}if(t instanceof HTMLMediaElement){if(this.clientNotified)return;t.autoplay&&(this.clientNotified=!0,this.autoplayDetectedFn(t))}}init(t){this.autoplayDetectedFn=t,this.observer=new MutationObserver(this.handleMutations.bind(this)),this.observer.observe(document,{childList:!0,subtree:!0});const e=document.querySelectorAll("audio, video");for(let t=0;t<e.length&&!this.clientNotified;++t)e[t].autoplay&&(this.clientNotified=!0,this.autoplayDetectedFn(e[t]))}handleMutations(t){t.forEach((t=>{for(const e of t.addedNodes)this._recursiveProcess(e),this.clientNotified&&this.observer.disconnect()}))}}const o="AUTO_RUN_VIDEO_SITE",n="PING_CONTENT_AUTOPLAY_DETECTION",i=0,s=0,r=1,c=2,a=3,l=4,d=1,u=2,h=3,f=4,m={BACKGROUND:"BACKGROUND",CONTENT:"CONTENT",TELEMETRY:"TELEMETRY"},F={DEFAULT:"color: #000000; font-weight: normal; font-style:normal; background: #FFFFFF;",BACKGROUND:"color: #8D0DBA; font-weight: bold; background: #FFFFFF;",CONTENT:"color: #F54A26; font-weight: bold; background: #FFFFFF;",TELEMETRY:"color: #147831; font-weight: bold; background: #FFFFFF;"};class g{static log(t,e=null){N(t,d,e)}static error(t,e=null){N(t,u,e)}static warn(t,e=null){N(t,h,e)}static debug(t,e=null){N(t,f,e)}}const N=(t,e,o)=>{const n=i;if(n===s)return;let g="chrome-extension:"===location.protocol?m.BACKGROUND:m.CONTENT;o&&m[o]&&(g=o);const N=new Date,b=e===u?t:`%c[${g} ${N.toLocaleString([],{hour:"2-digit",minute:"2-digit",hour12:!0})}]: %c${t}`,E=F.DEFAULT;let T=F[g];if(T||(T=E),n>=c&&e===u&&console.error(t),n>=r&&e===d&&console.log(b,T,E),n>=a&&e===h){const t="color: #FFA500; font-family: sans-serif; font-weight: bolder; text-shadow: #000 1px 1px;";console.log(`%cWARN - ${b}`,t,T,E)}if(n>=l&&e===f){const t="color: #FF33D7; font-family: sans-serif; font-weight: bolder; text-shadow: #000 1px 1px;";console.log(`%cDEBUG - ${b}`,t,T,E)}},b=async(t,e,o={},n={})=>{try{if(n?.tabId){const{tabId:i,frameId:s}=n;return await E(t,e,o,i,s)}if(n?.broadcast)return chrome.runtime.sendMessage({ipcId:t,command:e,...o}),!0;return await chrome.runtime.sendMessage({ipcId:t,command:e,...o})}catch(t){return g.warn(`Unexpected error when calling command: "${e}", err: ${t.message}`),null}},E=(t,e,o,n,i=null)=>{if(!chrome.tabs)throw new Error('"tabs" permission not set in manifest.');return chrome.tabs.sendMessage(n,{ipcId:t,command:e,...o},{frameId:i})};(new class extends t{constructor(){super(n)}autoRunVideo(t){((t,e={},o)=>{b("WA",t,e,o)})(o,{url:t})}main(){(new e).init((t=>this.autoRunVideo(t)))}}).main()})();
//# sourceMappingURL=../sourceMap/edge/scripts/content_autoplay_detection.js.map