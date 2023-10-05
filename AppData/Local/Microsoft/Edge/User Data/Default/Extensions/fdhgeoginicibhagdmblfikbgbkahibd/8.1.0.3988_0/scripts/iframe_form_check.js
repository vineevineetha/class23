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
 */(()=>{"use strict";const e=0,o=0,t=1,s=2,n=3,r=4,a=1,i=2,c=3,l=4,d={BACKGROUND:"BACKGROUND",CONTENT:"CONTENT",TELEMETRY:"TELEMETRY"},m={DEFAULT:"color: #000000; font-weight: normal; font-style:normal; background: #FFFFFF;",BACKGROUND:"color: #8D0DBA; font-weight: bold; background: #FFFFFF;",CONTENT:"color: #F54A26; font-weight: bold; background: #FFFFFF;",TELEMETRY:"color: #147831; font-weight: bold; background: #FFFFFF;"};class u{static log(e,o=null){F(e,a,o)}static error(e,o=null){F(e,i,o)}static warn(e,o=null){F(e,c,o)}static debug(e,o=null){F(e,l,o)}}const F=(u,F,h)=>{const g=e;if(g===o)return;let f="chrome-extension:"===location.protocol?d.BACKGROUND:d.CONTENT;h&&d[h]&&(f=h);const w=new Date,b=F===i?u:`%c[${f} ${w.toLocaleString([],{hour:"2-digit",minute:"2-digit",hour12:!0})}]: %c${u}`,C=m.DEFAULT;let E=m[f];if(E||(E=C),g>=s&&F===i&&console.error(u),g>=t&&F===a&&console.log(b,E,C),g>=n&&F===c){const e="color: #FFA500; font-family: sans-serif; font-weight: bolder; text-shadow: #000 1px 1px;";console.log(`%cWARN - ${b}`,e,E,C)}if(g>=r&&F===l){const e="color: #FF33D7; font-family: sans-serif; font-weight: bolder; text-shadow: #000 1px 1px;";console.log(`%cDEBUG - ${b}`,e,E,C)}},h=async(e,o,t={},s={})=>{try{if(s?.tabId){const{tabId:n,frameId:r}=s;return await g(e,o,t,n,r)}if(s?.broadcast)return chrome.runtime.sendMessage({ipcId:e,command:o,...t}),!0;return await chrome.runtime.sendMessage({ipcId:e,command:o,...t})}catch(e){return u.warn(`Unexpected error when calling command: "${o}", err: ${e.message}`),null}},g=(e,o,t,s,n=null)=>{if(!chrome.tabs)throw new Error('"tabs" permission not set in manifest.');return chrome.tabs.sendMessage(s,{ipcId:e,command:o,...t},{frameId:n})},f=(e,o={},t)=>h("WA",e,o,t),w="GET_TAB_AND_FRAME_ID",b="FORM_PRE_CHECK_PASSED";(new class{constructor(){this.pingCommand="PING_IFRAME_FORM_CHECK",this.basePingListener()}basePingListener(e=null){chrome.runtime.onMessage.addListener(((o,t,s)=>{if(t.id!==chrome.runtime.id)return;const{command:n}=o;n===this.pingCommand&&(s({content:!0}),"function"==typeof e&&e())}))}isPossibleFormPage(){let e=[...document.getElementsByTagName("input")];return e=e.filter((e=>!(e.name.toLowerCase().includes("search")||(e.ariaLabel?e.ariaLabel.toLowerCase():"").includes("search")||e.id.toLowerCase().includes("search")||e.className.toLowerCase().includes("search")||e.defaultValue.toLowerCase().includes("search")||e.value.toLowerCase().includes("search")||"hidden"===e.type.toLowerCase()||"checkbox"===e.type.toLowerCase()||"submit"===e.type.toLowerCase()||"search"===e.type.toLowerCase()||"file"===e.type.toLowerCase()||"button"===e.type.toLowerCase()))),e.length>0}async main(){const{frameId:e}=await f(w);if(this.isPossibleFormPage())f(b);else if(0===e){const e=new MutationObserver((()=>{this.isPossibleFormPage()&&(f(b),e.disconnect())})),o={childList:!0,subtree:!0};e.observe(document,o)}else setTimeout((()=>{this.isPossibleFormPage()&&f(b)}),1e3)}}).main()})();
//# sourceMappingURL=../sourceMap/edge/scripts/iframe_form_check.js.map