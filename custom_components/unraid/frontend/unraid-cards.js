var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,h=globalThis,g=h.trustedTypes,_=g?g.emptyScript:``,v=h.reactiveElementPolyfillSupport,y=(e,t)=>e,b={toAttribute(e,t){switch(t){case Boolean:e=e?_:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},x=(e,t)=>!l(e,t),S={attribute:!0,type:String,converter:b,reflect:!1,useDefault:!1,hasChanged:x};Symbol.metadata??=Symbol(`metadata`),h.litPropertyMetadata??=new WeakMap;var C=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=S){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??S}static _$Ei(){if(this.hasOwnProperty(y(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(y(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(y(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?b:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?b:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??x)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};C.elementStyles=[],C.shadowRootOptions={mode:`open`},C[y(`elementProperties`)]=new Map,C[y(`finalized`)]=new Map,v?.({ReactiveElement:C}),(h.reactiveElementVersions??=[]).push(`2.1.2`);var w=globalThis,T=e=>e,E=w.trustedTypes,D=E?E.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,O=`$lit$`,k=`lit$${Math.random().toFixed(9).slice(2)}$`,A=`?`+k,j=`<${A}>`,M=document,N=()=>M.createComment(``),P=e=>e===null||typeof e!=`object`&&typeof e!=`function`,ee=Array.isArray,te=e=>ee(e)||typeof e?.[Symbol.iterator]==`function`,ne="[ \t\n\f\r]",F=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,re=/-->/g,ie=/>/g,I=RegExp(`>|${ne}(?:([^\\s"'>=/]+)(${ne}*=${ne}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),ae=/'/g,oe=/"/g,se=/^(?:script|style|textarea|title)$/i,L=(e=>(t,...n)=>({_$litType$:e,strings:t,values:n}))(1),R=Symbol.for(`lit-noChange`),z=Symbol.for(`lit-nothing`),ce=new WeakMap,B=M.createTreeWalker(M,129);function le(e,t){if(!ee(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return D===void 0?t:D.createHTML(t)}var ue=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=F;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===F?c[1]===`!--`?o=re:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=I):(se.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=I):o=ie:o===I?c[0]===`>`?(o=i??F,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?I:c[3]===`"`?oe:ae):o===oe||o===ae?o=I:o===re||o===ie?o=F:(o=I,i=void 0);let d=o===I&&e[t+1].startsWith(`/>`)?` `:``;a+=o===F?n+j:l>=0?(r.push(s),n.slice(0,l)+O+n.slice(l)+k+d):n+k+(l===-2?t:d)}return[le(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},de=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=ue(t,n);if(this.el=e.createElement(l,r),B.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=B.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(O)){let t=u[o++],n=i.getAttribute(e).split(k),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?he:r[1]===`?`?ge:r[1]===`@`?_e:me}),i.removeAttribute(e)}else e.startsWith(k)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(se.test(i.tagName)){let e=i.textContent.split(k),t=e.length-1;if(t>0){i.textContent=E?E.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],N()),B.nextNode(),c.push({type:2,index:++a});i.append(e[t],N())}}}else if(i.nodeType===8){if(i.data===A)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(k,e+1))!==-1;)c.push({type:7,index:a}),e+=k.length-1}}a++}}static createElement(e,t){let n=M.createElement(`template`);return n.innerHTML=e,n}};function V(e,t,n=e,r){if(t===R)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=P(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=V(e,i._$AS(e,t.values),i,r)),t}var fe=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??M).importNode(t,!0);B.currentNode=r;let i=B.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new pe(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new ve(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=B.nextNode(),a++)}return B.currentNode=M,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},pe=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=z,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=V(this,e,t),P(e)?e===z||e==null||e===``?(this._$AH!==z&&this._$AR(),this._$AH=z):e!==this._$AH&&e!==R&&this._(e):e._$litType$===void 0?e.nodeType===void 0?te(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==z&&P(this._$AH)?this._$AA.nextSibling.data=e:this.T(M.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=de.createElement(le(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new fe(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=ce.get(e.strings);return t===void 0&&ce.set(e.strings,t=new de(e)),t}k(t){ee(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(N()),this.O(N()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=T(e).nextSibling;T(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},me=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=z,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=z}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=V(this,e,t,0),a=!P(e)||e!==this._$AH&&e!==R,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=V(this,r[n+o],t,o),s===R&&(s=this._$AH[o]),a||=!P(s)||s!==this._$AH[o],s===z?e=z:e!==z&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===z?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},he=class extends me{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===z?void 0:e}},ge=class extends me{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==z)}},_e=class extends me{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=V(this,e,t,0)??z)===R)return;let n=this._$AH,r=e===z&&n!==z||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==z&&(n===z||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},ve=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){V(this,e)}};(0,w.litHtmlPolyfillSupport)?.(de,pe),(w.litHtmlVersions??=[]).push(`3.3.3`);var ye=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new pe(t.insertBefore(N(),e),e,void 0,n??{})}return i._$AI(e),i},be=globalThis,H=class extends C{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=ye(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return R}};H._$litElement$=!0,H.finalized=!0,be.litElementHydrateSupport?.({LitElement:H}),(0,be.litElementPolyfillSupport)?.({LitElement:H}),(be.litElementVersions??=[]).push(`4.2.2`);var xe=`unraid-server-card`,Se=`unraid-server-card-editor`,Ce=`unraid-storage-card`,we=`unraid-storage-card-editor`,Te=`unraid-docker-card`,Ee=`unraid-docker-card-editor`,De=`unraid-ups-card`,Oe=`unraid-ups-card-editor`,ke=`unraid-vm-card`,Ae=`unraid-vm-card-editor`,je=`unraid-shares-card`,Me=`unraid-shares-card-editor`,Ne=`unraid-network-card`,Pe=`unraid-network-card-editor`,Fe=`unraid-dashboard-card`,Ie=`unraid-dashboard-card-editor`,Le=[o`
  :host {
    --unraid-primary: var(
      --primary-color,
      var(--ha-color-fill-primary-loud-resting, #03a9f4)
    );
    --unraid-accent: var(--unraid-primary);
    --unraid-online: var(--success-color, #00883c);
    --unraid-warning: var(--warning-color, #c94e00);
    --unraid-error: var(--error-color, #db4437);
    --unraid-standby: var(--disabled-text-color, #7a7a7a);
    --unraid-info: var(--info-color, var(--unraid-primary));
    --unraid-card-bg: var(--ha-card-background, var(--card-background-color, #ffffff));
    --unraid-border: var(--ha-card-border-color, var(--divider-color, #e0e0e0));
    --unraid-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg, 12px));
    --unraid-text: var(--primary-text-color, var(--ha-color-text-primary, #212121));
    --unraid-subtext: var(
      --secondary-text-color,
      var(--ha-color-text-secondary, #5e5e5e)
    );
    --unraid-control-border: var(--secondary-text-color, var(--unraid-subtext));
    --unraid-focus: var(--ha-color-focus, var(--unraid-text));
  }
`,o`
    :host {
      display: block;
      box-sizing: border-box;
      container-type: inline-size;
      font-family: var(--ha-card-font-family, var(--ha-font-family-body, inherit));
      font-size: var(--ha-font-size-m, 14px);
      line-height: var(--ha-line-height-normal, 1.6);
    }
    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }
    ha-card {
      padding: var(--ha-space-4, 16px);
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-3, 12px);
      background: var(--unraid-card-bg);
      border: var(--ha-card-border-width, 1px) solid var(--unraid-border);
      border-radius: var(--unraid-radius);
      color: var(--unraid-text);
    }
    :host([embedded]) ha-card {
      border: none;
      box-shadow: none;
      background: transparent;
      padding: 0;
    }
    button,
    input,
    select {
      font: inherit;
    }
    button {
      color: inherit;
      text-align: inherit;
      cursor: pointer;
      touch-action: manipulation;
    }
    button:disabled {
      cursor: default;
      opacity: 0.6;
    }
    [role="tabpanel"][hidden] {
      display: none;
    }
    [role="tabpanel"] {
      min-width: 0;
    }
    :where(button, a, input, select, [tabindex]):focus-visible {
      outline: 2px solid var(--unraid-focus);
      outline-offset: 2px;
    }
    .icon {
      display: inline-block;
      vertical-align: middle;
      fill: currentColor;
      flex-shrink: 0;
    }
    .sr-only {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }
    .header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--ha-space-3, 12px);
    }
    /* The title's natural width is the basis, so the badge stays beside it
       until both no longer fit; only then does the header wrap (e.g. a long
       Shares badge), and the title is never clipped to make room. */
    .header-main {
      display: flex;
      flex: 1 1 auto;
      align-items: center;
      gap: var(--ha-space-3, 12px);
      min-width: 0;
    }
    .header-icon {
      inline-size: var(--ha-space-10, 40px);
      block-size: var(--ha-space-10, 40px);
      border-radius: var(--ha-border-radius-lg, 12px);
      background: color-mix(in srgb, var(--unraid-accent) 12%, transparent);
      color: var(--unraid-accent);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .header-titles {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .header-title {
      margin: 0;
      font-size: var(--ha-card-header-font-size, var(--ha-font-size-l, 16px));
      font-weight: var(--ha-font-weight-heading, 700);
      color: var(--unraid-text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      line-height: var(--ha-line-height-condensed, 1.2);
    }
    .header-subtitle {
      font-size: var(--ha-font-size-s, 12px);
      color: var(--unraid-subtext);
      overflow-wrap: anywhere;
    }
    .header-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--ha-space-2, 8px);
      margin-inline-start: auto;
      max-inline-size: 100%;
      min-width: 0;
    }
    .server-switcher {
      min-block-size: var(--ha-space-10, 40px);
      max-inline-size: 100%;
      min-width: 0;
      padding: var(--ha-space-1, 4px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-pill, 9999px);
      border: 1px solid var(--unraid-control-border);
      background: var(--unraid-card-bg);
      color: var(--unraid-text);
      font-size: var(--ha-font-size-m, 14px);
      font-weight: var(--ha-font-weight-medium, 500);
      cursor: pointer;
    }
    .server-switcher:hover {
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: var(--ha-space-1, 4px);
      padding: var(--ha-space-1, 4px) var(--ha-space-2, 8px);
      border-radius: var(--ha-border-radius-pill, 9999px);
      font-size: var(--ha-font-size-s, 12px);
      font-weight: var(--ha-font-weight-medium, 500);
      line-height: var(--ha-line-height-condensed, 1.2);
      white-space: nowrap;
      color: var(--unraid-text);
      border: 1px solid var(--unraid-border);
    }
    button.badge {
      min-block-size: var(--ha-space-10, 40px);
      min-inline-size: var(--ha-space-10, 40px);
    }
    .badge-online {
      background: color-mix(in srgb, var(--unraid-online) 12%, var(--unraid-card-bg));
      border-color: color-mix(in srgb, var(--unraid-online) 35%, var(--unraid-card-bg));
    }
    .badge-warning {
      background: color-mix(in srgb, var(--unraid-warning) 12%, var(--unraid-card-bg));
      border-color: color-mix(
        in srgb,
        var(--unraid-warning) 35%,
        var(--unraid-card-bg)
      );
    }
    .badge-error {
      background: color-mix(in srgb, var(--unraid-error) 12%, var(--unraid-card-bg));
      border-color: color-mix(in srgb, var(--unraid-error) 35%, var(--unraid-card-bg));
    }
    .badge-standby {
      background: color-mix(in srgb, var(--unraid-standby) 12%, var(--unraid-card-bg));
    }
    .protected-badge {
      background: color-mix(in srgb, var(--unraid-standby) 12%, var(--unraid-card-bg));
      color: var(--unraid-text);
    }
    .protected-indicator {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: var(--ha-space-1, 4px);
      color: var(--unraid-subtext);
      flex-shrink: 0;
    }
    .pulse-dot {
      inline-size: var(--ha-space-2, 8px);
      block-size: var(--ha-space-2, 8px);
      border-radius: 50%;
      background: currentColor;
    }
    .health-summary {
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-2, 8px);
    }
    .health-toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ha-space-2, 8px);
      width: 100%;
      min-block-size: var(--ha-space-10, 40px);
      padding: var(--ha-space-2, 8px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-lg, 12px);
      border: 1px solid var(--unraid-control-border);
      background: color-mix(in srgb, var(--unraid-online) 10%, var(--unraid-card-bg));
      color: var(--unraid-text);
      font-size: var(--ha-font-size-m, 14px);
      min-width: 0;
      transition: background-color var(--ha-animation-duration-fast, 150ms) ease;
    }
    .health-toggle.health-warning {
      background: color-mix(in srgb, var(--unraid-warning) 12%, var(--unraid-card-bg));
    }
    .health-toggle.health-error {
      background: color-mix(in srgb, var(--unraid-error) 12%, var(--unraid-card-bg));
    }
    .health-toggle:hover {
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    .health-toggle-main {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--ha-space-2, 8px);
      min-width: 0;
      flex: 1;
    }
    .health-toggle-text {
      font-weight: var(--ha-font-weight-medium, 500);
      overflow-wrap: anywhere;
    }
    .health-indicator {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .health-indicator-healthy {
      color: var(--unraid-online);
    }
    .health-indicator-warning {
      color: var(--unraid-warning);
    }
    .health-indicator-error {
      color: var(--unraid-error);
    }
    .health-panel[hidden] {
      display: none;
    }
    .health-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-2, 8px);
    }
    .health-check-label {
      font-weight: var(--ha-font-weight-medium, 500);
      overflow-wrap: anywhere;
    }
    .service-chips {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
      gap: var(--ha-space-2, 8px);
    }
    .service-chip {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2, 8px);
      min-block-size: var(--ha-space-10, 40px);
      padding: var(--ha-space-2, 8px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-lg, 12px);
      background: color-mix(in srgb, var(--unraid-text) 3%, transparent);
      border: 1px solid var(--unraid-border);
      color: var(--unraid-text);
      min-width: 0;
      transition: border-color var(--ha-animation-duration-fast, 150ms) ease;
    }
    button.service-chip {
      width: 100%;
      border-color: var(--unraid-control-border);
    }
    button.service-chip:hover {
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
      background: color-mix(in srgb, var(--unraid-text) 6%, transparent);
    }
    .service-chip-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--unraid-accent);
      flex-shrink: 0;
    }
    .service-chip-text {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .service-chip-label {
      font-size: var(--ha-font-size-m, 14px);
      font-weight: var(--ha-font-weight-medium, 500);
      line-height: var(--ha-line-height-condensed, 1.2);
      overflow-wrap: anywhere;
    }
    .service-chip-count {
      font-size: var(--ha-font-size-s, 12px);
      color: var(--unraid-subtext);
      line-height: var(--ha-line-height-condensed, 1.2);
      overflow-wrap: anywhere;
    }
    .rings-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 80px), 1fr));
      gap: var(--ha-space-2, 8px);
    }
    .rings-grid.two {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .ring-card {
      background: color-mix(in srgb, var(--unraid-text) 3%, transparent);
      border: 1px solid var(--unraid-border);
      border-radius: var(--ha-border-radius-lg, 12px);
      padding: var(--ha-space-3, 12px) var(--ha-space-2, 8px);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: var(--ha-space-1, 4px);
      min-width: 0;
    }
    .ring-gauge {
      inline-size: var(--ha-space-14, 56px);
      block-size: var(--ha-space-14, 56px);
      border-radius: 50%;
      position: relative;
      display: grid;
      place-items: center;
      flex-shrink: 0;
      background: conic-gradient(
        var(--ring-color, var(--unraid-primary)) calc(var(--pct, 0) * 1%),
        color-mix(in srgb, var(--unraid-text) 55%, var(--unraid-card-bg)) 0
      );
    }
    .ring-gauge::after {
      content: "";
      position: absolute;
      inset: var(--ha-space-2, 8px);
      border-radius: 50%;
      background: var(--unraid-card-bg);
    }
    .ring-content {
      position: relative;
      z-index: 2;
      font-size: var(--ha-font-size-m, 14px);
      font-weight: var(--ha-font-weight-bold, 700);
      color: var(--unraid-text);
    }
    .ring-label {
      font-size: var(--ha-font-size-s, 12px);
      font-weight: var(--ha-font-weight-medium, 500);
      color: var(--unraid-text);
      line-height: var(--ha-line-height-condensed, 1.2);
    }
    .ring-subtext {
      font-size: var(--ha-font-size-s, 12px);
      color: var(--unraid-subtext);
      line-height: var(--ha-line-height-condensed, 1.2);
      overflow-wrap: anywhere;
    }
    .progress-bar {
      width: 100%;
      height: var(--ha-space-2, 8px);
      background: color-mix(in srgb, var(--unraid-text) 55%, var(--unraid-card-bg));
      border-radius: var(--ha-border-radius-pill, 9999px);
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      background: var(--fill-color, var(--unraid-accent));
      border-radius: inherit;
      transition: width var(--ha-animation-duration-normal, 250ms) ease;
    }
    .item-list {
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-2, 8px);
    }
    .storage-sort-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: var(--ha-space-2, 8px);
      min-width: 0;
    }
    .storage-sort-label {
      font-size: var(--ha-font-size-s, 12px);
      font-weight: var(--ha-font-weight-medium, 500);
      color: var(--unraid-subtext);
    }
    .storage-sort-select {
      min-block-size: var(--ha-space-10, 40px);
      max-inline-size: 100%;
      min-width: 0;
      padding: var(--ha-space-1, 4px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-pill, 9999px);
      border: 1px solid var(--unraid-control-border);
      background: var(--unraid-card-bg);
      color: var(--unraid-text);
      font-size: var(--ha-font-size-m, 14px);
      font-weight: var(--ha-font-weight-medium, 500);
      cursor: pointer;
    }
    .storage-sort-select:hover {
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    .disk-section {
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-2, 8px);
      min-width: 0;
    }
    .disk-section + .disk-section {
      margin-block-start: var(--ha-space-1, 4px);
    }
    .disk-section-heading {
      margin: 0;
      padding-inline: var(--ha-space-1, 4px);
      font-size: var(--ha-font-size-s, 12px);
      font-weight: var(--ha-font-weight-bold, 700);
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--unraid-subtext);
      overflow-wrap: anywhere;
    }
    .list-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--ha-space-2, 8px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-lg, 12px);
      background: color-mix(in srgb, var(--unraid-text) 3%, transparent);
      border: 1px solid var(--unraid-border);
      gap: var(--ha-space-3, 12px);
      font-size: var(--ha-font-size-m, 14px);
      min-width: 0;
      transition: border-color var(--ha-animation-duration-fast, 150ms) ease;
    }
    button.ring-card {
      border-color: var(--unraid-control-border);
    }
    button.list-row {
      border-color: var(--unraid-control-border);
      width: 100%;
      min-block-size: var(--ha-space-12, 48px);
    }
    .list-row:hover {
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    .row-left {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2, 8px);
      min-width: 0;
      flex: 1;
    }
    .row-right {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2, 8px);
      flex-shrink: 0;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--ha-space-2, 8px);
      min-block-size: var(--ha-space-10, 40px);
      min-inline-size: var(--ha-space-10, 40px);
      padding: var(--ha-space-2, 8px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-pill, 9999px);
      font-size: var(--ha-font-size-m, 14px);
      font-weight: var(--ha-font-weight-action, 500);
      border: 1px solid var(--unraid-control-border);
      background: color-mix(in srgb, var(--unraid-text) 6%, transparent);
      color: var(--unraid-text);
      transition: background-color var(--ha-animation-duration-fast, 150ms) ease;
    }
    .btn:hover {
      background: color-mix(in srgb, var(--unraid-text) 12%, transparent);
    }
    .btn-primary {
      background: color-mix(in srgb, var(--unraid-primary) 12%, var(--unraid-card-bg));
      color: var(--unraid-text);
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    .btn-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-inline-size: var(--ha-space-12, 48px);
      min-block-size: var(--ha-space-12, 48px);
      padding: var(--ha-space-2, 8px);
      border-radius: var(--ha-border-radius-pill, 9999px);
      border: 1px solid transparent;
      background: transparent;
      color: var(--unraid-subtext);
    }
    .btn-icon:hover {
      background: color-mix(in srgb, var(--unraid-text) 8%, transparent);
      color: var(--unraid-text);
    }
    a.btn,
    a.btn-icon,
    a.compact-btn,
    a.btn-compact {
      text-decoration: none;
    }
    .view-switcher {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 2px;
      border-radius: var(--ha-border-radius-pill, 9999px);
      border: 1px solid var(--unraid-control-border);
      background: color-mix(in srgb, var(--unraid-text) 4%, var(--unraid-card-bg));
      flex-shrink: 0;
    }
    .view-mode-btn,
    .view-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-inline-size: var(--ha-space-10, 40px);
      min-block-size: var(--ha-space-10, 40px);
      padding: var(--ha-space-1, 4px);
      border-radius: var(--ha-border-radius-pill, 9999px);
      border: 1px solid transparent;
      background: transparent;
      color: var(--unraid-subtext);
      transition: background-color var(--ha-animation-duration-fast, 150ms) ease;
    }
    .view-mode-btn:hover,
    .view-btn:hover {
      background: color-mix(in srgb, var(--unraid-text) 8%, transparent);
      color: var(--unraid-text);
    }
    .view-mode-btn.active,
    .view-btn.active {
      background: color-mix(in srgb, var(--unraid-primary) 12%, var(--unraid-card-bg));
      color: var(--unraid-text);
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    .compact-list {
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-1, 4px);
    }
    .compact-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--ha-space-1, 4px) var(--ha-space-2, 8px);
      border-radius: var(--ha-border-radius-md, 8px);
      background: color-mix(in srgb, var(--unraid-text) 3%, transparent);
      border: 1px solid var(--unraid-border);
      gap: var(--ha-space-2, 8px);
      min-width: 0;
      transition: border-color var(--ha-animation-duration-fast, 150ms) ease;
    }
    .compact-row:hover {
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    .compact-name-button,
    .compact-main {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2, 8px);
      min-width: 0;
      min-block-size: var(--ha-space-10, 40px);
      flex: 1;
      border: 0;
      background: transparent;
      padding: var(--ha-space-1, 4px);
      border-radius: var(--ha-border-radius-md, 8px);
      color: var(--unraid-text);
    }
    .compact-name-button .workload-avatar {
      width: 22px;
      height: 22px;
    }
    .compact-meta {
      font-size: var(--ha-font-size-s, 12px);
      color: var(--unraid-subtext);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .compact-status {
      font-size: var(--ha-font-size-s, 12px);
      color: var(--unraid-subtext);
      margin-inline-start: auto;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .compact-actions {
      display: flex;
      align-items: center;
      gap: var(--ha-space-1, 4px);
      flex-shrink: 0;
    }
    .compact-btn,
    .btn-compact {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-inline-size: var(--ha-space-10, 40px);
      min-block-size: var(--ha-space-10, 40px);
      padding: var(--ha-space-2, 8px);
      border-radius: var(--ha-border-radius-pill, 9999px);
      border: 1px solid transparent;
      background: transparent;
      color: var(--unraid-subtext);
      transition: background-color var(--ha-animation-duration-fast, 150ms) ease;
    }
    .compact-btn:hover,
    .btn-compact:hover {
      background: color-mix(in srgb, var(--unraid-text) 8%, transparent);
      color: var(--unraid-text);
    }
    .container-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
      gap: var(--ha-space-2, 8px);
    }
    .container-tile {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--ha-space-2, 8px);
      border-radius: var(--ha-border-radius-lg, 12px);
      background: color-mix(in srgb, var(--unraid-text) 4%, transparent);
      border: 1px solid var(--unraid-border);
      gap: var(--ha-space-1, 4px);
      min-width: 0;
      transition: border-color var(--ha-animation-duration-fast, 150ms) ease;
    }
    .container-tile:hover {
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    .tile-main,
    .workload-name-button {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2, 8px);
      min-width: 0;
      min-block-size: var(--ha-space-12, 48px);
      flex: 1;
      border: 0;
      background: transparent;
      padding: var(--ha-space-1, 4px);
      border-radius: var(--ha-border-radius-md, 8px);
      color: var(--unraid-text);
    }
    .workload-label {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .tile-name,
    .vm-name {
      font-size: var(--ha-font-size-m, 14px);
      font-weight: var(--ha-font-weight-medium, 500);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }
    .workload-status {
      font-size: var(--ha-font-size-s, 12px);
      color: var(--unraid-subtext);
    }
    .status-dot {
      width: var(--ha-space-2, 8px);
      height: var(--ha-space-2, 8px);
      border-radius: 50%;
      flex-shrink: 0;
    }
    .status-dot.online {
      background: var(--unraid-online);
    }
    .status-dot.paused {
      background: var(--warning-color, var(--unraid-warning, var(--unraid-standby)));
    }
    .status-dot.offline {
      background: var(--unraid-standby);
      border-radius: 2px;
    }
    .workload-avatar {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      flex: none;
      border-radius: 6px;
      background: color-mix(in srgb, var(--unraid-text) 8%, var(--unraid-card-bg));
      padding: 2px;
      box-sizing: border-box;
      color: var(--unraid-subtext);
    }
    .workload-avatar img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 4px;
      display: block;
    }
    .workload-avatar.stopped img,
    .workload-avatar.stopped svg {
      opacity: 0.6;
    }
    .workload-avatar .status-dot {
      position: absolute;
      inset-inline-end: -2px;
      inset-block-end: -2px;
      box-shadow: 0 0 0 2px var(--unraid-card-bg);
    }
    .divider {
      height: 1px;
      background: var(--unraid-border);
      width: 100%;
      margin: var(--ha-space-1, 4px) 0;
    }
    .detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
      gap: var(--ha-space-3, 12px);
      font-size: var(--ha-font-size-m, 14px);
    }
    /* Static and clickable items share one box, so both rows line up. */
    .detail-item {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--ha-space-1, 4px);
      min-width: 0;
      min-block-size: var(--ha-space-12, 48px);
      padding: var(--ha-space-1, 4px);
      border: 1px solid transparent;
      border-radius: var(--ha-border-radius-md, 8px);
      box-sizing: border-box;
    }
    button.detail-item {
      background: transparent;
    }
    .detail-label {
      color: var(--unraid-subtext);
      font-size: var(--ha-font-size-s, 12px);
    }
    .detail-val {
      max-inline-size: 100%;
      font-weight: var(--ha-font-weight-medium, 500);
      color: var(--unraid-text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    a.detail-val {
      display: inline-flex;
      align-items: center;
      min-block-size: var(--ha-space-10, 40px);
      white-space: normal;
      overflow-wrap: anywhere;
      text-decoration: underline;
      text-decoration-color: var(--unraid-accent);
    }
    .tab-strip {
      display: flex;
      gap: var(--ha-space-1, 4px);
      overflow-x: auto;
      overscroll-behavior-x: contain;
      padding: var(--ha-space-1, 4px);
      border-block-end: 1px solid var(--unraid-border);
      min-width: 0;
    }
    .tab-btn {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      gap: var(--ha-space-2, 8px);
      min-block-size: var(--ha-space-10, 40px);
      padding: var(--ha-space-2, 8px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-pill, 9999px);
      font-size: var(--ha-font-size-m, 14px);
      font-weight: var(--ha-font-weight-action, 500);
      background: transparent;
      border: 2px solid transparent;
      color: var(--unraid-subtext);
      cursor: pointer;
      white-space: nowrap;
      transition: background-color var(--ha-animation-duration-fast, 150ms) ease;
    }
    .tab-btn:hover {
      color: var(--unraid-text);
      background: color-mix(in srgb, var(--unraid-text) 5%, transparent);
    }
    .tab-btn.active {
      background: color-mix(in srgb, var(--unraid-primary) 12%, var(--unraid-card-bg));
      color: var(--unraid-text);
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    input[type="search"] {
      min-block-size: var(--ha-space-14, 56px);
      font: inherit;
    }
    .workload-controls {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--ha-space-2, 8px);
      min-width: 0;
    }
    .workload-search {
      display: flex;
      min-width: 0;
    }
    .workload-controls > .workload-search {
      flex: 1 1 160px;
    }
    .workload-search input[type="search"],
    input[type="search"].search-input {
      width: 100%;
      min-block-size: var(--ha-space-10, 40px);
      padding: var(--ha-space-2, 8px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-lg, 12px);
      border: 1px solid var(--unraid-control-border);
      background: var(--unraid-card-bg);
      color: var(--unraid-text);
      font-size: var(--ha-font-size-m, 14px);
      min-width: 0;
      box-sizing: border-box;
    }
    .workload-search input[type="search"]::placeholder,
    input[type="search"].search-input::placeholder {
      color: var(--unraid-subtext);
    }
    .workload-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ha-space-2, 8px);
      flex-wrap: wrap;
      min-width: 0;
    }
    .workload-toolbar > .tab-strip {
      flex: 1 1 auto;
      max-inline-size: 100%;
    }
    .toolbar-controls {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--ha-space-2, 8px);
      min-width: 0;
      max-inline-size: 100%;
    }
    .toolbar-select,
    .sort-select {
      min-block-size: var(--ha-space-10, 40px);
      max-inline-size: 100%;
      min-width: 0;
      padding: var(--ha-space-1, 4px) var(--ha-space-3, 12px);
      border-radius: var(--ha-border-radius-pill, 9999px);
      border: 1px solid var(--unraid-control-border);
      background: var(--unraid-card-bg);
      color: var(--unraid-text);
      font-size: var(--ha-font-size-m, 14px);
      font-weight: var(--ha-font-weight-medium, 500);
      cursor: pointer;
    }
    .toolbar-select:hover,
    .sort-select:hover {
      border-color: color-mix(in srgb, var(--unraid-primary) 50%, var(--unraid-text));
    }
    label {
      font-size: var(--ha-font-size-s, 12px);
      color: var(--unraid-subtext);
    }
    .empty-state {
      padding: var(--ha-space-4, 16px);
      text-align: center;
      color: var(--unraid-subtext);
    }
    .network-row {
      overflow-wrap: anywhere;
    }
    .network-row > span {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ha-space-2, 8px);
    }
    @container (max-width: 360px) {
      .list-row {
        flex-wrap: wrap;
      }
      .row-left {
        flex-wrap: wrap;
      }
      .workload-name-button {
        flex-basis: 100%;
      }
      .row-right {
        flex-wrap: wrap;
        justify-content: flex-end;
        margin-inline-start: auto;
        max-width: 100%;
      }
      .list-row > .row-right {
        flex-basis: 100%;
      }
      .container-tile {
        flex-wrap: wrap;
      }
      .tile-main {
        flex-basis: 100%;
      }
      .compact-row {
        flex-wrap: wrap;
      }
      .compact-name-button,
      .compact-main {
        flex-basis: 100%;
      }
      .compact-actions {
        flex-wrap: wrap;
        justify-content: flex-end;
        margin-inline-start: auto;
        max-width: 100%;
      }
      .network-row .row-left {
        flex-wrap: wrap;
      }
    }
    @container (max-width: 240px) {
      .rings-grid.two {
        grid-template-columns: 1fr;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        animation: none !important;
        transition: none !important;
        scroll-behavior: auto !important;
      }
    }
  `];function U(e,t,n,r){let i=new CustomEvent(t,{bubbles:r?.bubbles??!0,cancelable:!!r?.cancelable,composed:r?.composed??!0,detail:n});return e.dispatchEvent(i),i}var Re=`M13 14H11V9H13M13 18H11V16H13M1 21H23L12 2L1 21Z`,W=`M13,13H11V7H13M13,17H11V15H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z`,ze=`M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z`,Be=`M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z`,Ve=`M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z`,He=`M21.81 10.25C21.75 10.21 21.25 9.82 20.17 9.82C19.89 9.82 19.61 9.85 19.33 9.9C19.12 8.5 17.95 7.79 17.9 7.76L17.61 7.59L17.43 7.86C17.19 8.22 17 8.63 16.92 9.05C16.72 9.85 16.84 10.61 17.25 11.26C16.76 11.54 15.96 11.61 15.79 11.61H2.62C2.28 11.61 2 11.89 2 12.24C2 13.39 2.18 14.54 2.58 15.62C3.03 16.81 3.71 17.69 4.58 18.23C5.56 18.83 7.17 19.17 9 19.17C9.79 19.17 10.61 19.1 11.42 18.95C12.54 18.75 13.62 18.36 14.61 17.79C15.43 17.32 16.16 16.72 16.78 16C17.83 14.83 18.45 13.5 18.9 12.35H19.09C20.23 12.35 20.94 11.89 21.33 11.5C21.59 11.26 21.78 10.97 21.92 10.63L22 10.39L21.81 10.25M3.85 11.24H5.61C5.69 11.24 5.77 11.17 5.77 11.08V9.5C5.77 9.42 5.7 9.34 5.61 9.34H3.85C3.76 9.34 3.69 9.41 3.69 9.5V11.08C3.7 11.17 3.76 11.24 3.85 11.24M6.28 11.24H8.04C8.12 11.24 8.2 11.17 8.2 11.08V9.5C8.2 9.42 8.13 9.34 8.04 9.34H6.28C6.19 9.34 6.12 9.41 6.12 9.5V11.08C6.13 11.17 6.19 11.24 6.28 11.24M8.75 11.24H10.5C10.6 11.24 10.67 11.17 10.67 11.08V9.5C10.67 9.42 10.61 9.34 10.5 9.34H8.75C8.67 9.34 8.6 9.41 8.6 9.5V11.08C8.6 11.17 8.66 11.24 8.75 11.24M11.19 11.24H12.96C13.04 11.24 13.11 11.17 13.11 11.08V9.5C13.11 9.42 13.05 9.34 12.96 9.34H11.19C11.11 9.34 11.04 9.41 11.04 9.5V11.08C11.04 11.17 11.11 11.24 11.19 11.24M6.28 9H8.04C8.12 9 8.2 8.91 8.2 8.82V7.25C8.2 7.16 8.13 7.09 8.04 7.09H6.28C6.19 7.09 6.12 7.15 6.12 7.25V8.82C6.13 8.91 6.19 9 6.28 9M8.75 9H10.5C10.6 9 10.67 8.91 10.67 8.82V7.25C10.67 7.16 10.61 7.09 10.5 7.09H8.75C8.67 7.09 8.6 7.15 8.6 7.25V8.82C8.6 8.91 8.66 9 8.75 9M11.19 9H12.96C13.04 9 13.11 8.91 13.11 8.82V7.25C13.11 7.16 13.04 7.09 12.96 7.09H11.19C11.11 7.09 11.04 7.15 11.04 7.25V8.82C11.04 8.91 11.11 9 11.19 9M11.19 6.72H12.96C13.04 6.72 13.11 6.65 13.11 6.56V5C13.11 4.9 13.04 4.83 12.96 4.83H11.19C11.11 4.83 11.04 4.89 11.04 5V6.56C11.04 6.64 11.11 6.72 11.19 6.72M13.65 11.24H15.41C15.5 11.24 15.57 11.17 15.57 11.08V9.5C15.57 9.42 15.5 9.34 15.41 9.34H13.65C13.57 9.34 13.5 9.41 13.5 9.5V11.08C13.5 11.17 13.57 11.24 13.65 11.24`,Ue=`M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z`,We=`M7,15H9V18H11V15H13V18H15V15H17V18H19V9H15V6H9V9H5V18H7V15M4.38,3H19.63C20.94,3 22,4.06 22,5.38V19.63A2.37,2.37 0 0,1 19.63,22H4.38C3.06,22 2,20.94 2,19.63V5.38C2,4.06 3.06,3 4.38,3Z`,Ge=`M7,2V13H10V22L17,10H13L17,2H7Z`,Ke=`M10,4H4C2.89,4 2,4.89 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V8C22,6.89 21.1,6 20,6H12L10,4Z`,qe=`M6,2H18A2,2 0 0,1 20,4V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2M12,4A6,6 0 0,0 6,10C6,13.31 8.69,16 12.1,16L11.22,13.77C10.95,13.29 11.11,12.68 11.59,12.4L12.45,11.9C12.93,11.63 13.54,11.79 13.82,12.27L15.74,14.69C17.12,13.59 18,11.9 18,10A6,6 0 0,0 12,4M12,9A1,1 0 0,1 13,10A1,1 0 0,1 12,11A1,1 0 0,1 11,10A1,1 0 0,1 12,9M7,18A1,1 0 0,0 6,19A1,1 0 0,0 7,20A1,1 0 0,0 8,19A1,1 0 0,0 7,18M12.09,13.27L14.58,19.58L17.17,18.08L12.95,12.77L12.09,13.27Z`,Je=`M4,1C2.89,1 2,1.89 2,3V7C2,8.11 2.89,9 4,9H1V11H13V9H10C11.11,9 12,8.11 12,7V3C12,1.89 11.11,1 10,1H4M4,3H10V7H4V3M3,13V18L3,20H10V18H5V13H3M14,13C12.89,13 12,13.89 12,15V19C12,20.11 12.89,21 14,21H11V23H23V21H20C21.11,21 22,20.11 22,19V15C22,13.89 21.11,13 20,13H14M14,15H20V19H14V15Z`,G=`M12,17C10.89,17 10,16.1 10,15C10,13.89 10.89,13 12,13A2,2 0 0,1 14,15A2,2 0 0,1 12,17M18,20V10H6V20H18M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6C4.89,22 4,21.1 4,20V10C4,8.89 4.89,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z`,Ye=`M21,16H3V4H21M21,2H3C1.89,2 1,2.89 1,4V16A2,2 0 0,0 3,18H10V20H8V22H16V20H14V18H21A2,2 0 0,0 23,16V4C23,2.89 22.1,2 21,2Z`,Xe=`M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z`,Ze=`M14,19H18V5H14M6,19H10V5H6V19Z`,Qe=`M8,5.14V19.14L19,12.14L8,5.14Z`,$e=`M16.56,5.44L15.11,6.89C16.84,7.94 18,9.83 18,12A6,6 0 0,1 12,18A6,6 0 0,1 6,12C6,9.83 7.16,7.94 8.88,6.88L7.44,5.44C5.36,6.88 4,9.28 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12C20,9.28 18.64,6.88 16.56,5.44M13,3H11V13H13`,et=`M12,4C14.1,4 16.1,4.8 17.6,6.3C20.7,9.4 20.7,14.5 17.6,17.6C15.8,19.5 13.3,20.2 10.9,19.9L11.4,17.9C13.1,18.1 14.9,17.5 16.2,16.2C18.5,13.9 18.5,10.1 16.2,7.7C15.1,6.6 13.5,6 12,6V10.6L7,5.6L12,0.6V4M6.3,17.6C3.7,15 3.3,11 5.1,7.9L6.6,9.4C5.5,11.6 5.9,14.4 7.8,16.2C8.3,16.7 8.9,17.1 9.6,17.4L9,19.4C8,19 7.1,18.4 6.3,17.6Z`,tt=`M4,1H20A1,1 0 0,1 21,2V6A1,1 0 0,1 20,7H4A1,1 0 0,1 3,6V2A1,1 0 0,1 4,1M4,9H20A1,1 0 0,1 21,10V14A1,1 0 0,1 20,15H4A1,1 0 0,1 3,14V10A1,1 0 0,1 4,9M4,17H20A1,1 0 0,1 21,18V22A1,1 0 0,1 20,23H4A1,1 0 0,1 3,22V18A1,1 0 0,1 4,17M9,5H10V3H9V5M9,13H10V11H9V13M9,21H10V19H9V21M5,3V5H7V3H5M5,11V13H7V11H5M5,19V21H7V19H5Z`,nt=`M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5M11,7H13V13H11M11,15H13V17H11`,rt=`M10,17L6,13L7.41,11.59L10,14.17L16.59,7.58L18,9M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1Z`,it=`M9,16V10H5L12,3L19,10H15V16H9M5,20V18H19V20H5Z`,at=`M8 15C8.55 15 9 15.45 9 16C9 16.55 8.55 17 8 17C7.45 17 7 16.55 7 16C7 15.45 7.45 15 8 15M15.07 4.69L16.5 6.1L15.07 7.5L13.66 6.1L15.07 4.69M17.9 7.5L19.31 8.93L17.9 10.34L16.5 8.93L17.9 7.5M8 13C6.34 13 5 14.34 5 16C5 17.66 6.34 19 8 19C9.66 19 11 17.66 11 16C11 14.34 9.66 13 8 13M9.77 4.33L10.5 5.08L14.29 1.29C14.47 1.11 14.72 1 15 1C15.28 1 15.53 1.11 15.71 1.29L22.78 8.36L22.78 8.37C22.92 8.54 23 8.76 23 9C23 9.3 22.87 9.57 22.66 9.76L22.66 9.76L18.93 13.5L19.67 14.23L12.95 20.95C11.68 22.22 9.93 23 8 23C4.13 23 1 19.87 1 16C1 14.07 1.78 12.32 3.05 11.05L9.77 4.33M20.59 9L15 3.41L11.93 6.5L17.5 12.08L20.59 9Z`,ot=`M3,19H9V12H3V19M10,19H22V12H10V19M3,5V11H22V5H3Z`,st=`M3,11H11V3H3M3,21H11V13H3M13,21H21V13H13M13,3V11H21V3`,ct=`M9,5V9H21V5M9,19H21V15H9M9,14H21V10H9M4,9H8V5H4M4,19H8V15H4M4,14H8V10H4V14Z`;function K(e,t=20,n=`icon`){return L`
    <svg
      aria-hidden="true"
      focusable="false"
      class="${n}"
      style="width: ${t}px; height: ${t}px;"
      viewBox="0 0 24 24"
    >
      <path d="${e}" fill="currentColor"></path>
    </svg>
  `}var q=class extends H{static styles=Le;static editorTag=``;static async getConfigElement(){return document.createElement(this.editorTag)}static properties={hass:{attribute:!1},config:{attribute:!1}};_activeTabStripTouchIds=new Set;_tabStripTouchActive=!1;_isolatingTabStripTouch=!1;tabStripTouchListener={passive:!0,handleEvent:e=>{let t=e.currentTarget,n=!!(t&&t.scrollWidth>t.clientWidth),r=`changedTouches`in e?e.changedTouches:void 0;if(e.type===`touchstart`){if(this._tabStripTouchActive||(this._tabStripTouchActive=!0,this._isolatingTabStripTouch=n),r)for(let e of Array.from(r))this._activeTabStripTouchIds.add(e.identifier);this._isolatingTabStripTouch&&e.stopPropagation()}else if((this._tabStripTouchActive?this._isolatingTabStripTouch:n)&&e.stopPropagation(),e.type===`touchend`||e.type===`touchcancel`){if(r&&r.length>0)for(let e of Array.from(r))this._activeTabStripTouchIds.delete(e.identifier);else this._activeTabStripTouchIds.clear();this._activeTabStripTouchIds.size===0&&(this._tabStripTouchActive=!1,this._isolatingTabStripTouch=!1)}}};constructor(){super(),this.config={type:``}}willUpdate(e){super.willUpdate(e),e.has(`config`)&&(this.config.embedded?this.setAttribute(`embedded`,``):this.removeAttribute(`embedded`))}setConfig(e){if(!e||typeof e.type!=`string`)throw Error(`Invalid card configuration`);this.config={...e},this.config.embedded?this.setAttribute(`embedded`,``):this.removeAttribute(`embedded`)}getCardSize(){return 4}getWorkloadLabel(e,t,n,r){let i=e.attributes[t],a=typeof i==`string`&&i.trim()?i:void 0,o=r?.[a??n],s=this.hass?.formatEntityName?.(e)??e.attributes.friendly_name,c=a??(typeof s==`string`&&s.trim()?s:n);return{name:typeof o==`string`&&o.trim()?o:c,rawName:c}}getGridOptions(){return{columns:12,min_columns:6}}getUnraidDevices(){return this.hass?.devices?Object.values(this.hass.devices).filter(e=>e.identifiers?.some(([e])=>e===`unraid`)):[]}getActiveDevice(){let e=this.getUnraidDevices();if(e.length!==0){if(this.config.server){let t=e.find(e=>e.id===this.config.server||e.name?.toLowerCase()===this.config.server?.toLowerCase()||e.name_by_user?.toLowerCase()===this.config.server?.toLowerCase());if(t)return t}return e[0]}}getEntity(e,t){if(!this.hass?.states)return;let n=this.getActiveDevice(),r=n?.id;if(this.hass.entities&&r){for(let n of Object.values(this.hass.entities))if(n.device_id===r&&n.translation_key===e&&(!t||n.entity_id.startsWith(`${t}.`))){let e=this.hass.states[n.entity_id];if(e)return e}}return Object.values(this.hass.states).find(r=>{if(t&&!r.entity_id.startsWith(`${t}.`))return!1;if(this.hass?.entities){let e=this.hass.entities[r.entity_id];if(e&&e.platform!==`unraid`)return!1}let i=r.entity_id.split(`.`)[1]||``,a=i.endsWith(`_${e}`)||i===e||e===`uptime`&&(i.endsWith(`_up_since`)||i===`up_since`)||e===`network_interface_ip`&&i.includes(`_network_`)&&(i.endsWith(`_ip`)||i.endsWith(`_ip_address`));if(n?.name){let e=n.name.toLowerCase().replace(/[^a-z0-9]/g,`_`);return a&&i.includes(e)}return a})}getNetworkInterfaces(){if(!this.hass?.states)return[];let e=this.getActiveDevice(),t=e?.name?e.name.toLowerCase().replace(/[^a-z0-9]/g,`_`):void 0,n=new Map;for(let[r,i]of Object.entries(this.hass.states)){let a=this.hass.entities?.[r];if(a?.platform&&a.platform!==`unraid`||e&&a?.device_id&&a.device_id!==e.id||t&&!r.includes(t))continue;let o=r.match(/_network_([a-zA-Z0-9_-]+)_(inbound(?:_throughput)?|outbound(?:_throughput)?|rx(?:_throughput)?|tx(?:_throughput)?|speed|ip|ip_address|link)$/i);if(!o||!o[1]||!o[2])continue;let s=o[1],c=o[2].toLowerCase();n.has(s)||n.set(s,{name:s,displayName:s.toUpperCase()});let l=n.get(s);c.startsWith(`inbound`)||c.startsWith(`rx`)?l.rx=i:c.startsWith(`outbound`)||c.startsWith(`tx`)?l.tx=i:c===`speed`?l.speed=i:c===`ip`||c===`ip_address`?l.ip=i:c===`link`&&(l.link=i)}return Array.from(n.values()).sort((e,t)=>e.name.localeCompare(t.name,void 0,{numeric:!0}))}getBootDiskEntity(){if(!this.hass?.states)return;let e=this.getActiveDevice(),t=e?.name?e.name.toLowerCase().replace(/[^a-z0-9]/g,`_`):void 0;return Object.values(this.hass.states).find(e=>!e.entity_id.startsWith(`sensor.`)||t&&!e.entity_id.includes(t)?!1:(e.entity_id.includes(`_disk_flash_`)||e.entity_id.includes(`_disk_boot_`))&&e.entity_id.endsWith(`_usage`))}getEntities(e,t){if(!this.hass?.states)return[];let n=this.getActiveDevice(),r=n?.id;if(this.hass.entities&&r){let n=[];for(let i of Object.values(this.hass.entities))if(i.device_id===r&&i.translation_key===e&&(!t||i.entity_id.startsWith(`${t}.`))){let e=this.hass.states[i.entity_id];e&&n.push(e)}if(n.length>0)return n}let i=n?.name?n.name.toLowerCase().replace(/[^a-z0-9]/g,`_`):void 0,a=t=>{if(this.hass?.entities){let e=this.hass.entities[t.entity_id];if(e&&e.platform!==`unraid`)return!1}if(e===`disk_usage`)return(t.entity_id.includes(`_disk_`)||t.entity_id.includes(`_cache`)||t.entity_id.includes(`_parity`)||t.entity_id.includes(`_boot`)||t.entity_id.includes(`_flash`))&&/_usage(?:_\d+)?$/.test(t.entity_id)&&!t.entity_id.includes(`_array_usage`)&&!t.entity_id.includes(`_share_`);if(e===`disk_temperature`)return(t.entity_id.includes(`_disk_`)||t.entity_id.includes(`_cache`)||t.entity_id.includes(`_parity`)||t.entity_id.includes(`_boot`))&&/_(?:temperature|temp)(?:_\d+)?$/.test(t.entity_id);if(e===`disk_spin`)return(t.entity_id.includes(`_disk_`)||t.entity_id.includes(`_cache`)||t.entity_id.includes(`_parity`))&&/_spin(?:_\d+)?$/.test(t.entity_id);if(e===`disk_health`)return(t.entity_id.includes(`_disk_`)||t.entity_id.includes(`_cache`)||t.entity_id.includes(`_parity`)||t.entity_id.includes(`_boot`))&&/_health(?:_\d+)?$/.test(t.entity_id);if(e===`share_usage`||e===`share`)return t.entity_id.includes(`_share_`)&&t.entity_id.endsWith(`_usage`);let n=t.entity_id.split(`.`)[1]||``,r=e=>n===e||n.endsWith(`_${e}`)||n.includes(`_${e}_`)||n.startsWith(`${e}_`);return e===`virtual_machine`?r(`virtual_machine`)||r(`vm`):e===`virtual_machine_status`?r(`virtual_machine_status`)||r(`vm`)&&n.endsWith(`_status`):e===`vm_pause`?r(`vm_pause`)||r(`pause_vm`):e===`vm_resume`?r(`vm_resume`)||r(`resume_vm`):e===`vm_reboot`?r(`vm_reboot`)||r(`reboot_vm`):r(e)},o=Object.values(this.hass.states),s=t?o.filter(e=>e.entity_id.startsWith(`${t}.`)):o;return i?s.filter(e=>e.entity_id.includes(i)&&a(e)):s.filter(e=>a(e))}findEntity(e){if(this.hass?.states)return typeof e==`string`?this.hass.states[e]:Object.values(this.hass.states).find(t=>e.test(t.entity_id))}numericStateText(e){if(!e?.state.trim()||!Number.isFinite(Number(e.state)))return;if(this.hass?.formatEntityState)return this.hass.formatEntityState(e);let t=e.attributes.unit_of_measurement;return`${e.state}${typeof t==`string`&&t.trim()?` ${t}`:``}`}rateText(e){if(!e?.state.trim())return;let t=Number(e.state);if(!Number.isFinite(t))return;if(this.hass?.formatEntityState)return this.hass.formatEntityState(t<0?{...e,state:`0`}:e);let n=Math.max(0,t),r=e.attributes.unit_of_measurement,i=typeof r==`string`?r.trim():``;if(!i)return n<.1?`${(n*1e3).toFixed(1)} kB/s`:`${n.toFixed(2)} MB/s`;let a=[`B/s`,`kB/s`,`MB/s`,`GB/s`],o=[`B/s`,`KiB/s`,`MiB/s`,`GiB/s`],s=o.includes(i)&&i!==`B/s`,c=s?o:a,l=c.indexOf(i);if(l<0)return`${n} ${i}`;let u=s?1024:1e3,d=n*u**l,f=0;for(;d>=u&&f<c.length-1;)d/=u,f++;return`${d.toFixed(2)} ${c[f]}`}attributeText(e,t){for(let n of t){let t=e?.attributes[n];if(typeof t==`number`&&Number.isFinite(t))return String(t);if(typeof t==`string`&&t.trim()&&![`unknown`,`unavailable`].includes(t.trim().toLowerCase()))return t}}formatState(e,t=`Unavailable`){return e?this.hass?.formatEntityState?.(e)??{unknown:`Unknown`,unavailable:`Unavailable`}[e.state]??e.state:t}percentValue(e){if(!e?.state.trim())return null;let t=Number(e.state);return Number.isFinite(t)?Math.round(Math.min(100,Math.max(0,t))):null}handleTabKeydown(e){if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||![`ArrowLeft`,`ArrowRight`,`Home`,`End`].includes(e.key))return;let t=[...e.currentTarget.querySelectorAll(`button[role="tab"]`)],n=e.target.closest(`button[role="tab"]`),r=n?t.indexOf(n):-1;if(r<0)return;let i=getComputedStyle(this).direction===`rtl`,a=(e.key===`ArrowRight`?1:-1)*(i?-1:1),o=e.key===`Home`?0:e.key===`End`?t.length-1:(r+a+t.length)%t.length;e.preventDefault(),t[o]?.focus();for(let[e,n]of t.entries())n.tabIndex=e===o?0:-1;t[o]?.scrollIntoView({block:`nearest`,inline:`nearest`})}isReadOnly(){return this.config.read_only===!0}getProtectedSet(e){let t=new Set;if(!Array.isArray(e))return t;for(let n of e)if(typeof n==`string`){let e=n.trim();e&&t.add(e)}return t}async confirmAction(e){if(typeof window.loadCardHelpers==`function`)try{let t=await window.loadCardHelpers();if(typeof t?.showConfirmationDialog==`function`)return!!await t.showConfirmationDialog(this,{title:e.title,text:e.text,confirmText:e.confirmText,dismissText:e.dismissText??`Cancel`,destructive:e.destructive??!0})}catch{}return typeof window.confirm==`function`&&window.confirm(e.text)}async toggleEntity(e){if(!this.hass)return;let t=e.split(`.`)[0]||`homeassistant`;await this.hass.callService(t,`toggle`,{entity_id:e})}async pressButton(e){this.hass&&await this.hass.callService(`button`,`press`,{entity_id:e})}openMoreInfo(e){U(this,`hass-more-info`,{entityId:e})}navigate(e,t=!1){e&&(t?window.history.replaceState(null,``,e):window.history.pushState(null,``,e),U(window,`location-changed`,{replace:t}))}renderHeader(e,t,n,r){return this.config.embedded||this.config.hide_header?z:L`
      <div class="header">
        <div class="header-main">
          <div class="header-icon">${K(n,22)}</div>
          <div class="header-titles">
            <h2 class="header-title">${e}</h2>
            <span class="header-subtitle">${t}</span>
          </div>
        </div>
        ${r?L`<div class="header-actions">${r}</div>`:``}
      </div>
    `}},lt=[{value:`grid`,label:`Grid (icons and status)`},{value:`list`,label:`List (detailed table)`},{value:`compact`,label:`Compact (dense rows)`}],ut=new Set(lt.map(e=>e.value)),dt={"custom:unraid-server-card":{systemInfo:!0},"custom:unraid-storage-card":{sort:`storage`,readOnly:!0},"custom:unraid-docker-card":{viewMode:!0,filter:!0,pausedFilter:!0,updates:!0,sort:`docker`,showIcons:!0,readOnly:!0,protectedContainers:!0},"custom:unraid-vm-card":{viewMode:!0,defaultViewMode:`list`,filter:!0,pausedFilter:!0,sort:`vm`,readOnly:!0,protectedVms:!0},"custom:unraid-dashboard-card":{systemInfo:!0,viewMode:!0,filter:!0,pausedFilter:!0,updates:!0,showIcons:!0,readOnly:!0,protectedContainers:!0,protectedVms:!0,allServersWorkloads:!0}},ft={server:`Unraid server`,title:`Title`,view_mode:`Default view`,default_filter:`Default filter`,default_sort:`Default sort`,show_system_info:`Show system details`,show_icons:`Show container icons`,read_only:`Read-only mode`,protected_containers:`Protected containers`,protected_vms:`Protected virtual machines`},pt={server:`Leave empty to use the first Unraid server.`,title:`Leave empty for the default title.`,show_icons:`Load external Docker container icon images. Turn off to use the built-in Docker icon only.`,read_only:`Hide state-changing controls on this card while keeping details active.`,protected_containers:`Hide power controls for selected containers. Type a name to protect an offline container.`,protected_vms:`Hide power controls for selected virtual machines. Type a name to protect an offline VM.`},mt={view_mode:`grid`,default_filter:`all`,show_system_info:!0,show_icons:!0,read_only:!1,protected_containers:[],protected_vms:[]},ht=/^[0-9a-f]{32}$/;function gt(e){let t=[`all`,`running`];return(e.pausedFilter||e.updates)&&t.push(`paused`),t.push(`stopped`),e.updates&&t.push(`updates`),t}var _t={all:`All`,running:`Running`,paused:`Paused`,stopped:`Stopped`,updates:`Updates`},vt={docker:[{value:`default`,label:`Default (status, then name)`},{value:`name`,label:`Name (A–Z)`},{value:`cpu`,label:`CPU usage (high to low)`},{value:`ram`,label:`RAM usage (high to low)`}],storage:[{value:`slot`,label:`Slot / Name`},{value:`usage`,label:`Fullest %`},{value:`used`,label:`Most data`}],vm:[{value:`default`,label:`Default (status, then name)`},{value:`name`,label:`Name (A–Z)`}]},yt={docker:`default`,storage:`slot`,vm:`default`};function bt(e){return e?.devices?Object.values(e.devices).filter(e=>e.identifiers?.some(([e])=>e===`unraid`)):[]}function xt(e,t,n){let r=bt(e);if(r.length===0)return[];if(n)return r;if(t){let e=t.toLowerCase(),n=r.find(n=>n.id===t||n.name?.toLowerCase()===e||n.name_by_user?.toLowerCase()===e);if(n)return[n]}return r[0]?[r[0]]:[]}function St(e,t,n){let r=e.attributes[t];if(typeof r==`string`&&r.trim())return r.trim();let i=n.formatEntityName?.(e)??e.attributes.friendly_name;if(typeof i==`string`&&i.trim())return i.trim();let a=e.entity_id.split(`.`)[1]||``;return a.replace(/^.*?_(?:docker_container|container_switch|virtual_machine)_/,``)||a}function Ct(e,t,n,r){if(!e?.states)return[];let i=t===`container`?`docker_container`:`virtual_machine`,a=t===`container`?`container_name`:`vm_name`,o=xt(e,n,r),s=Object.values(e.states),c=n=>s.filter(r=>{if(!r.entity_id.startsWith(`switch.`))return!1;let a=e.entities?.[r.entity_id];if(a?.platform&&a.platform!==`unraid`)return!1;let o=r.entity_id.split(`.`)[1]||``;return t===`container`&&(a?.translation_key===`docker_container_autostart`||o.includes(`autostart`))||n&&!r.entity_id.includes(n)?!1:o===i||o.endsWith(`_${i}`)||o.includes(`_${i}_`)||o.startsWith(`${i}_`)}),l=[];if(o.length===0)l.push(...c());else for(let t of o){let n=[];if(e.entities){for(let r of Object.values(e.entities))if(r.device_id===t.id&&r.translation_key===i&&r.entity_id.startsWith(`switch.`)){let t=e.states[r.entity_id];t&&n.push(t)}}if(n.length>0)l.push(...n);else{let e=t.name?t.name.toLowerCase().replace(/[^a-z0-9]/g,`_`):void 0;l.push(...c(e))}}let u=new Set;for(let t of l){let n=St(t,a,e);n&&u.add(n)}return Array.from(u).sort((e,t)=>e.localeCompare(t))}function wt(e,t){return e===t?!0:Array.isArray(e)&&Array.isArray(t)?e.length===t.length&&e.every((e,n)=>e===t[n]):!1}function Tt(e,t){if(t!==void 0&&(!Array.isArray(t)||t.some(e=>typeof e!=`string`||!e.trim())))throw Error(`'${e}' must be a list of non-empty names.`)}function Et(e,t,n){let r=dt[e]??{},i=[{name:`server`,selector:{device:{filter:{integration:`unraid`}}}},{name:`title`,selector:{text:{}}}];if(r.viewMode&&i.push({name:`view_mode`,selector:{select:{mode:`dropdown`,options:[...lt]}}}),r.filter&&i.push({name:`default_filter`,selector:{select:{mode:`dropdown`,options:gt(r).map(e=>({value:e,label:_t[e]}))}}}),r.sort&&i.push({name:`default_sort`,selector:{select:{mode:`dropdown`,options:vt[r.sort].map(e=>({...e}))}}}),r.systemInfo&&i.push({name:`show_system_info`,selector:{boolean:{}}}),r.showIcons&&i.push({name:`show_icons`,selector:{boolean:{}}}),r.readOnly&&i.push({name:`read_only`,selector:{boolean:{}}}),r.protectedContainers){let e=Ct(t,`container`,n,!!r.allServersWorkloads).map(e=>({value:e,label:e}));i.push({name:`protected_containers`,selector:{select:{mode:`dropdown`,multiple:!0,custom_value:!0,options:e}}})}if(r.protectedVms){let e=Ct(t,`vm`,n,!!r.allServersWorkloads).map(e=>({value:e,label:e}));i.push({name:`protected_vms`,selector:{select:{mode:`dropdown`,multiple:!0,custom_value:!0,options:e}}})}return i}function Dt(e){let t=dt[e.type]??{},{server:n,title:r,view_mode:i,default_filter:a,default_sort:o,show_system_info:s,show_icons:c,read_only:l,protected_containers:u,protected_vms:d}=e;if(n!==void 0&&(typeof n!=`string`||!ht.test(n)))throw Error(`'server' names the server; edit this card in YAML.`);if(r!==void 0&&typeof r!=`string`)throw Error(`'title' must be text.`);if(t.viewMode&&i!==void 0&&(typeof i!=`string`||!ut.has(i)))throw Error(`'view_mode: ${String(i)}' is not supported here.`);if(t.filter&&a!==void 0&&!gt(t).includes(a))throw Error(`'default_filter: ${String(a)}' is not supported here.`);if(t.sort&&o!==void 0){let e=vt[t.sort].map(e=>e.value);if(typeof o!=`string`||!e.includes(o))throw Error(`'default_sort: ${String(o)}' is not supported here.`)}if(t.systemInfo&&s!==void 0&&typeof s!=`boolean`)throw Error(`'show_system_info' must be true or false.`);if(t.showIcons&&c!==void 0&&typeof c!=`boolean`)throw Error(`'show_icons' must be true or false.`);if(t.readOnly&&l!==void 0&&typeof l!=`boolean`)throw Error(`'read_only' must be true or false.`);t.protectedContainers&&Tt(`protected_containers`,u),t.protectedVms&&Tt(`protected_vms`,d)}var Ot;async function kt(){return customElements.get(`ha-form`)?!0:(Ot??=(async()=>{await customElements.get(`hui-button-card`)?.getConfigElement?.()})().catch(()=>void 0).finally(()=>{customElements.get(`ha-form`)||(Ot=void 0)}),await Ot,!!customElements.get(`ha-form`))}var J=class extends H{static properties={hass:{attribute:!1},_config:{state:!0},_formState:{state:!0}};_shown={};_schemaKey;_cachedSchema;static styles=o`
    .unavailable {
      margin: 0;
      color: var(--secondary-text-color);
    }
  `;constructor(){super(),this._formState=customElements.get(`ha-form`)?`ready`:`loading`}connectedCallback(){super.connectedCallback(),this._formState!==`ready`&&(this._formState=`loading`,kt().then(e=>{this._formState=e?`ready`:`failed`}))}setConfig(e){Dt(e),this._config={...e}}_getSchema(){let e=this._config.type,t=this._config.server,n=dt[e]??{},r=!!n.allServersWorkloads,i=n.protectedContainers?Ct(this.hass,`container`,t,r):[],a=n.protectedVms?Ct(this.hass,`vm`,t,r):[],o=`${e}\0${t??``}\0${i.join(``)}\0${a.join(``)}`;if(this._schemaKey===o&&this._cachedSchema)return this._cachedSchema;let s=Et(e,this.hass,t);return this._schemaKey=o,this._cachedSchema=s,s}_valueChanged(e){if(e.stopPropagation(),!this._config)return;let t={...this._config};for(let[n,r]of Object.entries(e.detail.value)){let e=Array.isArray(r)?Array.from(new Set(r.filter(e=>typeof e==`string`).map(e=>e.trim()).filter(Boolean))):r;wt(e,this._shown[n])||(e===``||e==null||Array.isArray(e)&&e.length===0?delete t[n]:t[n]=e)}this._config=t,U(this,`config-changed`,{config:this._config})}_computeLabel=e=>ft[e.name]??e.name;_computeHelper=e=>pt[e.name];render(){if(!this._config)return L``;if(this._formState!==`ready`)return L`<p class="unavailable">
        ${this._formState===`loading`?`Loading the editor…`:`The visual editor could not load. Use the code editor, or reopen this card's editor to try again.`}
      </p>`;let e=this._getSchema(),t=dt[this._config.type]??{},n={...this._config};for(let{name:r}of e)if(n[r]===void 0){if(r===`view_mode`&&t.defaultViewMode)n[r]=t.defaultViewMode;else if(r===`default_sort`&&t.sort)n[r]=yt[t.sort];else if(r in mt){let e=mt[r];n[r]=Array.isArray(e)?[...e]:e}}return this._shown=n,L`
      <ha-form
        .hass=${this.hass}
        .data=${n}
        .schema=${e}
        .computeLabel=${this._computeLabel}
        .computeHelper=${this._computeHelper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `}},At=class extends J{},jt=class extends J{},Mt=class extends J{},Nt=class extends J{},Pt=class extends J{},Ft=class extends J{},It=class extends J{},Lt=class extends J{};function Rt(e,t){if(!customElements.get(e))try{customElements.define(e,t)}catch(n){if(n instanceof Error&&(n.name===`NotSupportedError`||n.message.includes(`already been registered`))){class n extends t{}customElements.define(e,n)}else throw n}}function Y(e){Rt(e.tag,e.card),Rt(e.editorTag,e.editor),window.customCards??=[],window.customCards.some(t=>t.type===e.tag)||window.customCards.push({type:e.tag,name:e.name,description:e.description,preview:!0,documentationURL:`https://github.com/tinkerologie/ha-unraid`})}var zt=new Map([[`parity_check`,`Parity Check`],[`read_check`,`Read Check`],[`parity_sync`,`Parity Sync`],[`data_rebuild`,`Data Rebuild`],[`disk_clear`,`Disk Clear`],[`other`,`Array Operation`]]),Bt=45,Vt=55,Ht=60,Ut=70,Wt=[{role:`parity`,label:`Parity`},{role:`array`,label:`Array Disks`},{role:`cache`,label:`Pools / Cache`},{role:`boot`,label:`Flash (Boot)`}],Gt=[{value:`slot`,label:`Slot / Name`},{value:`usage`,label:`Fullest %`},{value:`used`,label:`Most data`}],Kt={b:1,kb:1024,kib:1024,mb:1024**2,mib:1024**2,gb:1024**3,gib:1024**3,tb:1024**4,tib:1024**4,pb:1024**5,pib:1024**5};function qt(e){return e===`slot`||e===`usage`||e===`used`}function Jt(e){if(typeof e!=`string`)return null;let t=e.trim();if(!t)return null;let n=t.match(/^(\d+(?:\.\d+)?|\.\d+)\s*(b|kib|kb|mib|mb|gib|gb|tib|tb|pib|pb)$/i);if(!n||!n[1]||!n[2])return null;let r=Number(n[1]),i=Kt[n[2].toLowerCase()];if(!Number.isFinite(r)||r<0||i===void 0)return null;let a=r*i;return Number.isFinite(a)?a:null}function Yt(e){if(!e?.state.trim())return null;let t=Number(e.state);return Number.isFinite(t)?Math.min(100,Math.max(0,t)):null}function Xt(e){if(typeof e==`number`)return Number.isFinite(e)?e:void 0;if(typeof e==`string`){let t=e.trim();if(!t)return;let n=Number(t);return Number.isFinite(n)?n:void 0}}function Zt(e){let t=Xt(e);if(t!==void 0)return{displayValue:t,celsius:t,unit:`°C`}}function Qt(e,t){let n=Xt(e);if(n===void 0)return;let r=typeof t==`string`?t.trim():``,i=r===`°F`||r.toUpperCase()===`F`,a=i?`°F`:`°C`;return{displayValue:n,celsius:i?(n-32)*5/9:n,unit:a}}function $t(e,t){t&&(e.temp=`${t.displayValue}${t.unit}`,e.tempNum=t.displayValue,e.tempCelsius=t.celsius,e.tempUnit=t.unit)}function en(e,t){return e===!1||t?.trim().toLowerCase()===`nvme`}function tn(e,t){return e>(t?Ut:Vt)?`var(--unraid-error)`:e>(t?Ht:Bt)?`var(--unraid-warning)`:`var(--unraid-online)`}function nn(e){let t=e.attributes.type;if(typeof t==`string`)return t.trim().toUpperCase()||void 0}function rn(e){if(e)switch(e.trim().toUpperCase()){case`PARITY`:return`parity`;case`DATA`:return`array`;case`CACHE`:return`cache`;case`FLASH`:case`BOOT`:return`boot`;default:return}}function an(e){let t=e.toLowerCase();return t.includes(`parity`)?`parity`:t.includes(`boot`)||t.includes(`flash`)?`boot`:t.includes(`cache`)||t.includes(`pool`)?`cache`:`array`}function on(e,t){return rn(e)??an(t)}function X(e,t){let n=nn(t);n&&(e.diskType&&rn(e.diskType)||(e.diskType=n))}function sn(e,t){return e.name.localeCompare(t.name,void 0,{numeric:!0})}function cn(e,t,n,r){return e!==null&&t!==null?e===t?sn(n,r):t-e:e===null?t===null?sn(n,r):1:-1}function ln(e,t,n){let r=[...e];return t===`parity`||t===`boot`||n===`slot`?r.sort(sn):n===`usage`?r.sort((e,t)=>cn(e.usageSortValue,t.usageSortValue,e,t)):r.sort((e,t)=>cn(e.usedBytes,t.usedBytes,e,t))}function un(e,t){e.rotational===void 0&&typeof t.attributes.rotational==`boolean`&&(e.rotational=t.attributes.rotational),e.transport===void 0&&typeof t.attributes.transport==`string`&&t.attributes.transport.trim()&&(e.transport=t.attributes.transport.trim())}function dn(e,t){let n=e.trim().replace(/_(usage|temperature|temp|errors|health|spin)(?:_\d+)?$/i,``),r=n.match(/^(?:.*?\s+)?(?:Disk\s+)?([a-zA-Z0-9_-]+)(?:\s+(?:usage|health|temperature|temp|spin|errors))?$/i);if(r&&r[1]){let e=r[1],t=e.match(/^disk[_\s]?(\d+)$/i);if(t)return`Disk ${t[1]}`;if(/^\d+$/.test(e))return`Disk ${e}`;if(e.toLowerCase()===`parity`)return`Parity`;let n=e.match(/^parity[_\s]?(\d+)$/i);return n?`Parity ${n[1]}`:e.toLowerCase()===`cache`?`Cache`:e.toLowerCase().startsWith(`cache_`)?`Cache (${e.slice(6).toUpperCase()})`:e.toLowerCase()===`boot`||e.toLowerCase()===`flash`?`Flash (Boot)`:e.replace(/\b\w/g,e=>e.toUpperCase())}return n||t}function Z(e){let t=(e.split(`.`)[1]||``).replace(/^.*?_disk_/,``).replace(/_(usage|temperature|temp|errors|health|spin)(?:_\d+)?$/i,``).toLowerCase().replace(/_/g,``),n=t.match(/^(?:disk)?(\d+)$/);return n?`disk${n[1]}`:t}Y({tag:Ce,editorTag:we,card:class extends q{static editorTag=we;static properties={...q.properties,_sort:{state:!0}};constructor(){super(),this._sort=`slot`}willUpdate(e){super.willUpdate(e),e.has(`config`)&&e.get(`config`)?.default_sort!==this.config.default_sort&&(this._sort=qt(this.config.default_sort)?this.config.default_sort:`slot`)}handleSortChange=e=>{let t=e.currentTarget;t&&qt(t.value)&&(this._sort=t.value)};getDisks(){let e=this.getEntities(`disk_usage`),t=this.getEntities(`disk_health`,`binary_sensor`).filter(e=>{let t=this.hass?.entities?.[e.entity_id]?.translation_key;if(t===`parity_status`||t===`parity_valid`)return!1;if(t===`disk_health`)return!0;let n=e.entity_id.split(`.`)[1]??``,r=[`device`,`smart_status`,`filesystem`,`spinning`,`standby`].some(t=>{let n=e.attributes[t];return n!=null&&(typeof n!=`string`||!!n.trim())});return n.includes(`_disk_`)||!/(?:^|_)parity_health(?:_\d+)?$/.test(n)||r}),n=this.getEntities(`disk_temperature`),r=this.getEntities(`disk_error_count`),i=this.getEntities(`disk_spin`,`switch`),a=new Map,o=e=>{let t=e.attributes.device;return typeof t==`string`&&t.trim()?t.trim().toLowerCase():void 0},s=new Map,c=new Set;for(let n of[e,t]){let e=new Map;for(let t of n){let n=o(t);if(!n)continue;let r=Z(t.entity_id),i=e.get(n);i!==void 0&&i!==r&&c.add(n),e.set(n,r),s.has(n)||s.set(n,r)}}let l=e=>{let t=o(e);return t&&s.has(t)&&!c.has(t)?`device:${t}`:void 0},u=new Map;for(let n of[...e,...t]){let e=l(n);if(!e)continue;let t=Z(n.entity_id),r=u.get(t)??new Set;r.add(e),u.set(t,r)}let d=e=>{let t=l(e);if(t)return t;let n=Z(e.entity_id),r=o(e),i=u.get(n);return!r&&i?.size===1?i.values().next().value:`token:${n}`},f=new Map;for(let t of e){let e=d(t),n=f.get(e);(!n||this.percentValue(n)===null&&this.percentValue(t)!==null)&&f.set(e,t)}for(let e of f.values()){let t=d(e),n=dn(e.attributes.friendly_name||Z(e.entity_id),Z(e.entity_id)),r=on(nn(e),n),i=e.attributes.spin_state===`active`||e.attributes.spinning===!0,o=Zt(e.attributes.temperature_celsius??e.attributes.temperature),s=Number(e.attributes.num_errors??0),c=e.attributes.status||`DISK_OK`,l=this.attributeText(e,[`used`,`fs_used`]),u={id:t,name:n,role:r,isParity:r===`parity`,isCache:r===`cache`,isBoot:r===`boot`,usagePct:this.percentValue(e),usageSortValue:Yt(e),temp:`*`,errors:s,health:`healthy`,statusText:c,isSpinning:i,usedSpace:l,usedBytes:Jt(l),freeSpace:this.attributeText(e,[`free`,`fs_free`]),totalSpace:this.attributeText(e,[`total`,`fs_size`])};$t(u,o),un(u,e),X(u,e),a.set(t,u)}for(let e of t){let t=d(e);if(a.has(t))continue;let n=Z(e.entity_id);if(n.includes(`disabled`)||n.includes(`missing`)||n.includes(`invalid`)||!l(e)&&(u.get(n)?.size??0)>1)continue;let r=dn(e.attributes.friendly_name||Z(e.entity_id),Z(e.entity_id)),i=on(nn(e),r),o=e.attributes.spinning===!0||e.attributes.standby!==void 0&&!e.attributes.standby,s=Zt(e.attributes.temperature),c=e.attributes.status||`DISK_OK`,f={id:t,name:r,role:i,isParity:i===`parity`,isCache:i===`cache`,isBoot:i===`boot`,usagePct:null,usageSortValue:null,temp:`*`,errors:0,health:e.state===`on`?`error`:`healthy`,statusText:c,isSpinning:o,usedBytes:null};$t(f,s),un(f,e),X(f,e),a.set(t,f)}for(let e of n){let t=d(e),n=a.get(t);n&&(un(n,e),X(n,e),e.state!==`unavailable`&&e.state!==`unknown`&&$t(n,Qt(e.state,e.attributes.unit_of_measurement)))}for(let e of r){let t=d(e),n=a.get(t);if(n){X(n,e);let t=Number(e.state);isNaN(t)||(n.errors=t)}}for(let e of i){let t=d(e),n=a.get(t);n&&(X(n,e),n.isSpinning=e.state===`on`,n.spinEntityId=e.entity_id)}for(let e of t){let t=d(e),n=a.get(t);n&&(un(n,e),X(n,e),e.attributes.status&&(n.statusText=e.attributes.status),e.attributes.spinning===void 0?e.attributes.standby!==void 0&&(n.isSpinning=!e.attributes.standby):n.isSpinning=!!e.attributes.spinning,e.attributes.temperature!==void 0&&n.temp===`*`&&$t(n,Zt(e.attributes.temperature)),e.state===`on`&&(n.health=`error`))}for(let e of a.values()){e.role=on(e.diskType,e.name),e.isParity=e.role===`parity`,e.isCache=e.role===`cache`,e.isBoot=e.role===`boot`;let t=(e.statusText||``).toUpperCase(),n=t.includes(`ERR`)||t.includes(`WRONG`)||t.includes(`INVALID`)||t.includes(`DSBL`)||t.includes(`FAIL`);e.health=e.health===`error`||n||e.errors>=10?`error`:e.errors>0?`warning`:`healthy`}let p={parity:0,array:1,cache:2,boot:3};return Array.from(a.values()).sort((e,t)=>e.role===t.role?sn(e,t):p[e.role]-p[t.role])}async handleParityToggle(e,t){(!t||await this.confirmAction({title:`Cancel parity check`,text:`Are you sure you want to cancel the running parity check?`,confirmText:`Cancel check`,dismissText:`Keep running`,destructive:!0}))&&await this.toggleEntity(e)}isUsable(e){if(!e||!e.state)return!1;let t=e.state.toLowerCase().trim();return t!==`unavailable`&&t!==`unknown`&&t!==`none`&&t!==`--`}getParityViewState(){let e=this.getEntity(`parity_valid`,`binary_sensor`),t=this.getEntity(`parity_check_running`,`binary_sensor`),n=this.getEntity(`parity_status`,`binary_sensor`)??this.getEntity(`parity_status`),r=this.getEntity(`parity_progress`),i=`unknown`;if(this.isUsable(e)){let t=e.state.toLowerCase().trim();t===`off`?i=`valid`:t===`on`&&(i=`invalid`)}else if(this.isUsable(n)){let e=n.state.toLowerCase().trim();if(e===`off`)i=`valid`;else if(e===`on`){let e=String(n.attributes?.status??``).toLowerCase().trim();e!==`running`&&e!==`paused`&&(i=`invalid`)}}let a=`unknown`;if(this.isUsable(t)){let e=t.state.toLowerCase().trim();e===`off`?a=`idle`:e===`on`&&(a=String(t.attributes?.status??``).toLowerCase().trim()===`paused`?`paused`:`running`)}else if(this.isUsable(n)){let e=String(n.attributes?.status??``).toLowerCase().trim();e===`running`?a=`running`:e===`paused`?a=`paused`:n.state.toLowerCase().trim()===`off`&&(a=`idle`)}return{validity:i,activity:a,progressPct:this.percentValue(r)}}renderDiskRow(e,t){let n=e.tempNum??parseFloat(e.temp),r=e.tempCelsius??n,i=e.tempUnit??`°C`,a=e.isSpinning&&Number.isFinite(n)&&Number.isFinite(r)&&e.temp!==`*`&&e.temp!==`unavailable`,o=en(e.rotational,e.transport),s=a?tn(r,o):`var(--unraid-standby)`,c=a?`${Math.round(n)}${i}`:`--`,l=e.health===`healthy`?L`
            <span
              class="badge badge-online"
              style="font-size: var(--ha-font-size-s, 12px); gap: 4px;"
            >
              ${K(ze,11)}
              <span>Healthy</span>
            </span>
          `:e.health===`warning`?L`
              <span
                class="badge badge-warning"
                style="font-size: var(--ha-font-size-s, 12px); gap: 4px;"
              >
                ${K(W,11)}
                <span>Warning${e.errors>0?` (${e.errors})`:``}</span>
              </span>
            `:L`
              <span
                class="badge badge-error"
                style="font-size: var(--ha-font-size-s, 12px); gap: 4px;"
              >
                ${K(W,11)}
                <span>Error${e.errors>0?` (${e.errors})`:``}</span>
              </span>
            `;return L`
      <div class="list-row">
        <div class="row-left">
          ${e.isBoot?L`
                  <span
                    class="badge badge-online"
                    style="font-size: var(--ha-font-size-s, 12px); gap: 4px; min-width: 60px; justify-content: center;"
                    title="USB Flash Boot Drive"
                  >
                    ${K(at,11)}
                    <span>Flash</span>
                  </span>
                `:!t&&e.spinEntityId?L`
                    <button
                      type="button"
                      class="badge ${e.isSpinning?`badge-online`:`badge-standby`}"
                      style="cursor: pointer; border: none;"
                      title="Spin ${e.isSpinning?`down`:`up`} ${e.name}"
                      aria-label="Spin ${e.isSpinning?`down`:`up`} ${e.name}"
                      @click=${()=>this.toggleEntity(e.spinEntityId)}
                    >
                      <span
                        class="status-dot ${e.isSpinning?`online`:`offline`}"
                      ></span>
                      <span>${e.isSpinning?`Active`:`Standby`}</span>
                    </button>
                  `:L`
                    <span
                      class="badge ${e.isSpinning?`badge-online`:`badge-standby`}"
                    >
                      <span
                        class="status-dot ${e.isSpinning?`online`:`offline`}"
                      ></span>
                      <span>${e.isSpinning?`Active`:`Standby`}</span>
                    </span>
                  `}

          <span
            class="disk-name"
            style="font-weight: var(--ha-font-weight-medium, 500); min-width: 75px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
          >
            ${e.name}
          </span>
        </div>

        <div class="row-right">
          <span
            class="badge"
            style="color: var(--unraid-text); background: color-mix(in srgb, ${e.isBoot?`var(--unraid-subtext)`:s} 12%, transparent); min-width: 44px; justify-content: center;"
            title="${e.isBoot?`USB Flash Drive`:e.isSpinning?`Temperature: ${c}`:`Disk is in standby`}"
          >
            ${e.isBoot?`--`:c}
          </span>
          ${l}
          <div style="display: flex; align-items: center; gap: 6px; width: 85px;">
            ${e.isParity?L`
                    <span
                      style="font-size: var(--ha-font-size-s, 12px); color: var(--unraid-text); font-weight: 500; font-family: var(--ha-font-family-code, monospace);"
                    >
                      Parity
                    </span>
                  `:L`
                    <div class="progress-bar" style="height: 4px; flex: 1;">
                      <div
                        class="progress-fill"
                        style="width: ${e.usagePct??0}%; background: ${e.isBoot?`var(--unraid-warning)`:e.isCache?`var(--unraid-info)`:`var(--unraid-accent)`};"
                      ></div>
                    </div>
                    <span
                      style="font-size: var(--ha-font-size-s, 12px); font-family: var(--ha-font-family-code, monospace); color: var(--unraid-subtext);"
                    >
                      ${e.usagePct===null?`—`:`${e.usagePct}%`}
                    </span>
                  `}
          </div>
        </div>
      </div>
    `}getDiskSections(e){let t=[];for(let n of Wt){let r=e.filter(e=>e.role===n.role);r.length>0&&t.push({...n,disks:ln(r,n.role,this._sort)})}return t}render(){let e=this.isReadOnly(),t=this.getEntity(`array_usage`),n=this.getEntity(`parity_check`,`switch`),r=this.getEntity(`last_parity_check_date`),i=this.getEntity(`last_parity_check_errors`),a=this.percentValue(t),o=this.attributeText(t,[`used`,`capacity_used`]),s=this.attributeText(t,[`total`,`capacity_total`]),c=this.attributeText(t,[`free`,`capacity_free`]),l=this.getParityViewState(),{validity:u}=l,d=this.getEntity(`array_operation`,`sensor`),f=d?.state,p=zt.get(f??``),{activity:m,progressPct:h}=l;if(p){m=d?.attributes.paused===!0?`paused`:`running`;let e=this.getEntity(`array_operation_progress`,`sensor`);e&&(h=this.percentValue(e))}else f===`idle`&&(m=`idle`);let g=m===`running`||m===`paused`,_=!p&&f!==`idle`||(f===`idle`||f===`parity_check`||f===`read_check`)&&n?.state===(g?`on`:`off`),v=`badge-standby`,y=`Parity Status Unknown`,b=nt;u===`valid`?(v=`badge-online`,y=`Parity Valid`,b=rt):u===`invalid`&&(v=`badge-warning`,y=`Parity Check Needed`,b=nt);let x=this.getDisks(),S=L`
      <span class="badge ${v}">
        ${K(b,13)}
        <span>${y}</span>
      </span>
    `,C;if(g){let e=m===`paused`?`Paused`:`In Progress`,t=h===null?``:` (${h}%)`;C=`${p??`Parity Check`} ${e}${t}`}else C=u===`valid`?`Parity Status: Valid`:u===`invalid`?`Parity Status: Check Needed`:`Parity Status: Unknown`;let w=u===`valid`||g?ze:W,T=u===`valid`||g?`var(--unraid-online)`:`var(--unraid-warning)`,E=this.isUsable(r),D=Number(i?.state),O=this.isUsable(i)&&!isNaN(D)&&D>0,k=``;E?k=`Last check: ${r.state}`:u===`valid`&&(k=`Parity healthy`);let A=O?` • ${i.state} errors`:``,j=!!(k||A);return L`
      <ha-card>
        ${this.renderHeader(this.config.title||`Storage Array & Disks`,`${o??(a===null?`—`:`${a}%`)} used of ${s??`Array`}${c?` (${c} Free)`:``}`,qe,S)}
        <div style="display: flex; flex-direction: column; gap: 4px;">
          <div
            style="display: flex; justify-content: space-between; font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-medium, 500);"
          >
            <span>Array Capacity</span>
            <span>${a===null?`—`:`${a}%`}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${a??0}%;"></div>
          </div>
        </div>
        <div
          class="list-row"
          style="background: color-mix(in srgb, var(--unraid-text) 5%, transparent);"
        >
          <div class="row-left">
            <div style="color: ${T}">${K(w,18)}</div>
            <div style="display: flex; flex-direction: column; min-width: 0;">
              <span
                style="font-weight: var(--ha-font-weight-medium, 500); font-size: var(--ha-font-size-s, 12px);"
              >
                ${C}
              </span>
              ${j?L`
                      <span
                        style="font-size: var(--ha-font-size-s, 12px); color: var(--unraid-subtext);"
                      >
                        ${k}${A}
                      </span>
                    `:z}
            </div>
          </div>
          <div class="row-right">
            ${!e&&n&&_?L`
                    <button
                      type="button"
                      class="btn ${g?`btn`:`btn-primary`}"
                      aria-label="${g?`Cancel parity check`:`Check parity now`}"
                      @click=${()=>void this.handleParityToggle(n.entity_id,g)}
                    >
                      ${K(g?Ze:Qe,20)}
                      <span>${g?`Cancel`:`Check Now`}</span>
                    </button>
                  `:z}
          </div>
        </div>
        ${x.length>0?L`
                <div class="storage-sort-bar">
                  <label class="storage-sort-label" for="storage-sort">Sort disks</label>
                  <select
                    id="storage-sort"
                    class="storage-sort-select"
                    .value=${this._sort}
                    @change=${this.handleSortChange}
                  >
                    ${Gt.map(e=>L`
                        <option
                          value=${e.value}
                          ?selected=${this._sort===e.value}
                        >
                          ${e.label}
                        </option>
                      `)}
                  </select>
                </div>
              `:z}
        <div class="item-list">
          ${x.length>0?this.getDiskSections(x).map(t=>L`
                    <div class="disk-section" data-role=${t.role}>
                      <h3 class="disk-section-heading">${t.label}</h3>
                      ${t.disks.map(t=>this.renderDiskRow(t,e))}
                    </div>
                  `):L`<div
                  style="text-align: center; color: var(--unraid-subtext); font-size: var(--ha-font-size-m, 14px); padding: 12px;"
                >
                  No disk devices found
                </div>`}
        </div>
      </ha-card>
    `}},editor:jt,name:`Unraid Storage & Disks Card`,description:`Array capacity, parity checks, and interactive disk tray with spin state controls.`});var fn=45,pn=55,mn=60,hn=70,gn=new Set([`LOWBATT`,`LB`,`FSD`,`OVER`,`OVERLOAD`,`RB`,`OFFLINE`,`OFF`,`FAULT`,`COMMLOST`,`REPLACEBATT`,`NOBATT`]),_n=new Set([`ONBATT`,`OB`,`DISCHRG`,`DISCHARGING`,`BATTERY`]);function Q(e){return e?.state.trim().toLowerCase()===`unavailable`}function $(e){return e?.state.trim().toLowerCase()===`unknown`}function vn(e){if(typeof e==`number`)return Number.isFinite(e)&&e>=0?Math.floor(e):null;if(typeof e==`string`){let t=e.trim();if(!t)return null;let n=Number(t);return Number.isFinite(n)&&n>=0?Math.floor(n):null}return null}function yn(e){if(typeof e==`number`)return Number.isFinite(e)?e:void 0;if(typeof e==`string`){let t=e.trim();if(!t)return;let n=Number(t);return Number.isFinite(n)?n:void 0}}function bn(e,t){let n=yn(e);if(n===void 0)return;let r=typeof t==`string`?t.trim():``,i=r===`°F`||r.toUpperCase()===`F`,a=i?`°F`:`°C`,o=i?(n-32)*5/9:n;return{display:`${n}${a}`,celsius:o}}function xn(e){let t=(e.split(`.`)[1]||``).replace(/^.*?_disk_/,``).replace(/_(usage|temperature|temp|errors|error_count|health|spin)(?:_\d+)?$/i,``).toLowerCase().replace(/_/g,``),n=t.match(/^(?:disk)?(\d+)$/);return n?`disk${n[1]}`:t}function Sn(e){let t=e.attributes.device;return typeof t==`string`&&t.trim()?t.trim().toLowerCase():void 0}function Cn(e,t){let n=t?.[e.entity_id]?.translation_key;if(n===`parity_status`||n===`parity_valid`)return!1;if(n===`disk_health`)return!0;let r=e.entity_id.split(`.`)[1]??``,i=xn(e.entity_id);if(i.includes(`disabled`)||i.includes(`missing`)||i.includes(`invalid`))return!1;let a=[`device`,`smart_status`,`filesystem`,`spinning`,`standby`].some(t=>{let n=e.attributes[t];return n!=null&&(typeof n!=`string`||!!n.trim())});return r.includes(`_disk_`)||!/(?:^|_)parity_health(?:_\d+)?$/.test(r)||a}function wn(e,t){if(!e&&!t)return null;if(e&&!Q(e)&&!$(e)){let n=e.state.trim().toLowerCase();return n===`started`||n===`normal`?t?.state.trim().toLowerCase()===`off`?{id:`array`,category:`array`,label:`Array`,detail:`Stopped`,severity:`error`,entityId:t.entity_id}:Q(t)?{id:`array`,category:`array`,label:`Array`,detail:`Unavailable`,severity:`warning`,entityId:t.entity_id}:{id:`array`,category:`array`,label:`Array`,detail:`Started`,severity:`healthy`,entityId:e.entity_id}:{id:`array`,category:`array`,label:`Array`,detail:n===`stopped`?`Stopped`:e.state.trim()||`Not started`,severity:`error`,entityId:e.entity_id}}if(t&&!Q(t)&&!$(t)){let e=t.state.trim().toLowerCase()===`on`;return{id:`array`,category:`array`,label:`Array`,detail:e?`Started`:`Stopped`,severity:e?`healthy`:`error`,entityId:t.entity_id}}let n=Q(e)?e:Q(t)?t:e??t;return{id:`array`,category:`array`,label:`Array`,detail:Q(n)?`Unavailable`:`Unknown`,severity:`warning`,entityId:n.entity_id}}function Tn(e,t,n){let r=e??t;if(!r&&!n)return null;if(r?.state.trim().toLowerCase()===`on`)return{id:`parity`,category:`parity`,label:`Parity`,detail:`Invalid`,severity:`error`,entityId:r.entity_id};let i=n?vn(n.state):null;return i!==null&&i>0?{id:`parity`,category:`parity`,label:`Parity`,detail:`${i} ${i===1?`error`:`errors`}`,severity:`warning`,entityId:n.entity_id}:Q(r)?{id:`parity`,category:`parity`,label:`Parity`,detail:`Unavailable`,severity:`warning`,entityId:r.entity_id}:Q(n)?{id:`parity`,category:`parity`,label:`Parity`,detail:`Unavailable`,severity:`warning`,entityId:n.entity_id}:{id:`parity`,category:`parity`,label:`Parity`,detail:`Valid`,severity:`healthy`,entityId:(r??n).entity_id}}function En(e,t){e.rotational===void 0&&typeof t.attributes.rotational==`boolean`&&(e.rotational=t.attributes.rotational),e.transport===void 0&&typeof t.attributes.transport==`string`&&t.attributes.transport.trim()&&(e.transport=t.attributes.transport.trim())}function Dn(e,t){let n=typeof t.attributes.spin_state==`string`?t.attributes.spin_state.trim().toLowerCase():void 0;n===`standby`?e.standby=!0:n===`active`?e.standby=!1:typeof t.attributes.spinning==`boolean`?e.standby=!t.attributes.spinning:typeof t.attributes.standby==`boolean`&&(e.standby=t.attributes.standby)}function On(e){let t=e.diskHealthEntities.filter(t=>Cn(t,e.entityRegistry)),{diskUsageEntities:n,diskTempEntities:r,diskErrorEntities:i}=e;if(t.length===0&&n.length===0&&r.length===0&&i.length===0)return[];let a=new Map,o=new Set;for(let e of[n,t]){let t=new Map;for(let n of e){let e=Sn(n);if(!e)continue;let r=xn(n.entity_id),i=t.get(e);i!==void 0&&i!==r&&o.add(e),t.set(e,r),a.has(e)||a.set(e,r)}}let s=e=>{let t=Sn(e);return t&&a.has(t)&&!o.has(t)?`device:${t}`:void 0},c=new Map;for(let e of[...n,...t]){let t=s(e);if(!t)continue;let n=xn(e.entity_id),r=c.get(n)??new Set;r.add(t),c.set(n,r)}let l=e=>{let t=s(e);if(t)return t;let n=xn(e.entity_id),r=Sn(e),i=c.get(n);return!r&&i?.size===1?i.values().next().value:`token:${n}`},u=new Map,d=e=>{let t=l(e),n=u.get(t);if(!n){let r=xn(e.entity_id);n={key:t,name:dn(typeof e.attributes.friendly_name==`string`&&e.attributes.friendly_name||r,r),errorCount:0},u.set(t,n)}return n};for(let e of n){let t=d(e);t.usageEntity??=e,En(t,e),Dn(t,e);let n=vn(e.attributes.num_errors);n!==null&&n>t.errorCount&&(t.errorCount=n);let r=bn(e.attributes.temperature_celsius??e.attributes.temperature);r&&(t.temp??=r)}for(let e of t){let t=d(e);t.healthEntity??=e,En(t,e),Dn(t,e);let n=bn(e.attributes.temperature);n&&(t.temp??=n)}for(let e of r){let t=d(e);if(t.tempEntity??=e,En(t,e),Dn(t,e),!Q(e)&&!$(e)){let n=bn(e.state,e.attributes.unit_of_measurement);n&&(t.temp=n)}}for(let e of i){let t=d(e);t.errorEntity??=e;let n=vn(e.state);n!==null&&n>t.errorCount&&(t.errorCount=n)}let f=[],p;for(let e of u.values()){let t=e.healthEntity?.entity_id??e.usageEntity?.entity_id??e.tempEntity?.entity_id??e.errorEntity?.entity_id;if(!t)continue;p??=t;let n=e.rotational===!1||e.transport?.trim().toLowerCase()===`nvme`,r=n?mn:fn,i=n?hn:pn,a=e.standby===!0;e.healthEntity?.state.trim().toLowerCase()===`on`?f.push({id:`disk:${e.key}`,category:`disks`,label:e.name,detail:`Health problem`,severity:`error`,entityId:e.healthEntity.entity_id}):!a&&e.temp&&e.temp.celsius>i?f.push({id:`disk:${e.key}`,category:`disks`,label:e.name,detail:`${e.temp.display} (critical)`,severity:`error`,entityId:e.tempEntity?.entity_id??e.usageEntity?.entity_id??t}):e.errorCount>0?f.push({id:`disk:${e.key}`,category:`disks`,label:e.name,detail:`${e.errorCount} ${e.errorCount===1?`error`:`errors`}`,severity:`warning`,entityId:e.errorEntity?.entity_id??e.usageEntity?.entity_id??t}):!a&&e.temp&&e.temp.celsius>r?f.push({id:`disk:${e.key}`,category:`disks`,label:e.name,detail:`${e.temp.display} (warm)`,severity:`warning`,entityId:e.tempEntity?.entity_id??e.usageEntity?.entity_id??t}):Q(e.healthEntity)?f.push({id:`disk:${e.key}`,category:`disks`,label:e.name,detail:`Unavailable`,severity:`warning`,entityId:e.healthEntity.entity_id}):Q(e.errorEntity)?f.push({id:`disk:${e.key}`,category:`disks`,label:e.name,detail:`Unavailable`,severity:`warning`,entityId:e.errorEntity.entity_id}):!e.healthEntity&&Q(e.usageEntity)&&f.push({id:`disk:${e.key}`,category:`disks`,label:e.name,detail:`Unavailable`,severity:`warning`,entityId:e.usageEntity.entity_id})}if(f.length>0)return f.sort((e,t)=>e.severity===t.severity?e.label.localeCompare(t.label,void 0,{numeric:!0}):e.severity===`error`?-1:1);if(!p)return[];let m=u.size;return[{id:`disks`,category:`disks`,label:`Disks`,detail:m===1?`1 disk healthy`:`All ${m} disks healthy`,severity:`healthy`,entityId:p}]}function kn(e,t){if(!e&&!t)return null;let n=e?vn(e.state):null,r=t?vn(t.state):null;if(n!==null&&n>0){let t=`${n} ${n===1?`alert`:`alerts`}`;return{id:`notifications`,category:`notifications`,label:`Notifications`,detail:r!==null&&r>0?`${t}, ${r} ${r===1?`warning`:`warnings`}`:t,severity:`error`,entityId:e.entity_id}}return r!==null&&r>0?{id:`notifications`,category:`notifications`,label:`Notifications`,detail:`${r} ${r===1?`warning`:`warnings`}`,severity:`warning`,entityId:t.entity_id}:Q(e)?{id:`notifications`,category:`notifications`,label:`Notifications`,detail:`Unavailable`,severity:`warning`,entityId:e.entity_id}:Q(t)?{id:`notifications`,category:`notifications`,label:`Notifications`,detail:`Unavailable`,severity:`warning`,entityId:t.entity_id}:{id:`notifications`,category:`notifications`,label:`Notifications`,detail:`No unread alerts`,severity:`healthy`,entityId:(e??t).entity_id}}function An(e){let t=e.trim(),n=t.toUpperCase(),r=n.split(/[\s,;_/-]+/).filter(Boolean);return r.some(e=>gn.has(e))||/\bLOW\s+BATT/.test(n)||/\bCOMM\s*LOST\b/.test(n)||/\bREPLACE\s+BATT/.test(n)?{severity:`error`,detail:t}:r.some(e=>_n.has(e))||/\bON\s+BATT/.test(n)?{severity:`warning`,detail:t}:{severity:`healthy`,detail:t||`Online`}}function jn(e,t){if(!e&&!t)return null;if(e?.state.trim().toLowerCase()===`off`)return{id:`ups`,category:`ups`,label:`UPS`,detail:`Disconnected`,severity:`error`,entityId:e.entity_id};if(t&&!Q(t)&&!$(t)){let e=An(t.state);if(e.severity!==`healthy`)return{id:`ups`,category:`ups`,label:`UPS`,detail:e.detail,severity:e.severity,entityId:t.entity_id}}return Q(e)?{id:`ups`,category:`ups`,label:`UPS`,detail:`Unavailable`,severity:`warning`,entityId:e.entity_id}:Q(t)?{id:`ups`,category:`ups`,label:`UPS`,detail:`Unavailable`,severity:`warning`,entityId:t.entity_id}:{id:`ups`,category:`ups`,label:`UPS`,detail:t&&!$(t)&&t.state.trim()?t.state.trim():`Online`,severity:`healthy`,entityId:(t??e).entity_id}}function Mn(e){let t=[],n=wn(e.arrayState,e.arrayStarted);n&&t.push(n);let r=Tn(e.parityValid,e.parityStatus,e.lastParityCheckErrors);r&&t.push(r),t.push(...On(e));let i=kn(e.unreadAlerts,e.unreadWarnings);i&&t.push(i);let a=jn(e.upsConnected,e.upsStatus);a&&t.push(a);let o=0,s=0;for(let e of t)e.severity===`error`?o++:e.severity===`warning`&&s++;let c=o>0?`error`:s>0?`warning`:`healthy`,l=[];o>0&&l.push(`${o} ${o===1?`error`:`errors`}`),s>0&&l.push(`${s} ${s===1?`warning`:`warnings`}`);let u=l.length>0?l.join(`, `):`All systems healthy`;return{severity:c,errorCount:o,warningCount:s,summaryText:u,checks:t}}Y({tag:xe,editorTag:Se,card:class extends q{static editorTag=Se;static properties={...q.properties,_healthExpanded:{state:!0}};constructor(){super(),this._healthExpanded=!1}healthIcon(e){return e===`error`?W:e===`warning`?Re:ze}healthBadgeClass(e){return e===`error`?`badge-error`:e===`warning`?`badge-warning`:`badge-online`}getHealthSummary(){return Mn({arrayState:this.getEntity(`array_state`),arrayStarted:this.getEntity(`array_started`,`binary_sensor`),parityValid:this.getEntity(`parity_valid`,`binary_sensor`),parityStatus:this.getEntity(`parity_status`,`binary_sensor`),lastParityCheckErrors:this.getEntity(`last_parity_check_errors`,`sensor`),diskHealthEntities:this.getEntities(`disk_health`,`binary_sensor`),diskUsageEntities:this.getEntities(`disk_usage`),diskTempEntities:this.getEntities(`disk_temperature`),diskErrorEntities:this.getEntities(`disk_error_count`),unreadAlerts:this.getEntity(`notifications_unread_alert`),unreadWarnings:this.getEntity(`notifications_unread_warning`),upsConnected:this.getEntity(`ups_connected`,`binary_sensor`),upsStatus:this.getEntity(`ups_status`,`sensor`),entityRegistry:this.hass?.entities})}extractVmSlug(e){let t=e.split(`.`)[1]||``;return t.replace(/^.*?_virtual_machine_status_/,``).replace(/^virtual_machine_status_/,``).replace(/^.*?_virtual_machine_/,``).replace(/^virtual_machine_/,``).replace(/_status$/,``).replace(/_virtual_machine$/,``)||t}getServiceChips(){let e=[],t=new Set(this.getEntities(`docker_container_autostart`,`switch`).map(e=>e.entity_id)),n=this.getEntities(`docker_container`,`switch`).filter(e=>!t.has(e.entity_id));if(n.length>0){let t=n.filter(e=>{let t=typeof e.attributes.status==`string`&&e.attributes.status.trim().toLowerCase()===`paused`;return e.state===`on`&&!t}).length;e.push({tab:`docker`,label:`Docker`,icon:He,running:t,total:n.length})}let r=this.getEntities(`virtual_machine`,`switch`);if(r.length>0){let t=this.getEntities(`virtual_machine_status`,`sensor`),n=new Map;for(let e of t)n.set(this.extractVmSlug(e.entity_id),e);let i=r.filter(e=>{let t=this.extractVmSlug(e.entity_id),r=n.get(t),i=typeof e.attributes.state==`string`?e.attributes.state.trim().toLowerCase():``,a=r?.state.trim().toLowerCase()??``,o=i===`paused`||a===`paused`;return e.state===`on`&&!o}).length;e.push({tab:`vms`,label:`Virtual Machines`,icon:Ye,running:i,total:r.length})}return e}renderServiceChips(){let e=this.getServiceChips();return e.length===0?z:L`
      <div class="service-chips">
        ${e.map(e=>{let t=`${e.running} of ${e.total} running`,n=L`
            <span class="service-chip-icon" aria-hidden="true">
              ${K(e.icon,18)}
            </span>
            <span class="service-chip-text">
              <span class="service-chip-label">${e.label}</span>
              <span class="service-chip-count">${t}</span>
            </span>
          `;return this.config.embedded?L`
                <button
                  type="button"
                  class="service-chip"
                  data-tab=${e.tab}
                  @click=${()=>U(this,`unraid-navigate-tab`,{tab:e.tab})}
                >
                  ${n}
                </button>
              `:L`<div class="service-chip service-chip-static">${n}</div>`})}
      </div>
    `}renderHealthSummary(e){return e.checks.length===0?z:L`
      <div class="health-summary">
        <button
          type="button"
          class="health-toggle health-${e.severity}"
          aria-expanded=${this._healthExpanded?`true`:`false`}
          aria-controls="health-summary-panel"
          @click=${()=>{this._healthExpanded=!this._healthExpanded}}
        >
          <span class="health-toggle-main">
            <span
              class="health-indicator health-indicator-${e.severity}"
              aria-hidden="true"
            >
              ${K(this.healthIcon(e.severity),18)}
            </span>
            <span class="health-toggle-text">${e.summaryText}</span>
          </span>
          ${K(this._healthExpanded?Ve:Be,20)}
        </button>
        <div
          id="health-summary-panel"
          class="health-panel"
          ?hidden=${!this._healthExpanded}
        >
          <ul class="health-list" role="list">
            ${e.checks.map(e=>L`
                <li>
                  <button
                    type="button"
                    class="list-row health-row health-row-${e.severity}"
                    @click=${()=>this.openMoreInfo(e.entityId)}
                  >
                    <span class="row-left">
                      <span
                        class="health-indicator health-indicator-${e.severity}"
                        aria-hidden="true"
                      >
                        ${K(this.healthIcon(e.severity),18)}
                      </span>
                      <span class="health-check-label">${e.label}</span>
                    </span>
                    <span class="row-right">
                      <span class="badge ${this.healthBadgeClass(e.severity)}"
                        >${e.detail}</span
                      >
                    </span>
                  </button>
                </li>
              `)}
          </ul>
        </div>
      </div>
    `}formatUptime(e){if(!e)return`Unknown`;let t=e.trim(),n=0;if(/^\d+(\.\d+)?$/.test(t))n=Math.floor(Number(t));else{let t=new Date(e);if(!isNaN(t.getTime()))n=Math.max(0,Math.floor((Date.now()-t.getTime())/1e3));else return e}let r=Math.floor(n/86400),i=Math.floor(n%86400/3600),a=Math.floor(n%3600/60);return r>0?`${r}d ${i}h`:i>0?`${i}h ${a}m`:`${a}m`}render(){let e=this.getActiveDevice(),t=this.config.title||e?.name_by_user||e?.name||`Unraid Server`,n=this.getEntity(`cpu_usage`),r=this.getEntity(`ram_usage`),i=this.getEntity(`array_usage`),a=this.getEntity(`array_state`),o=this.getEntity(`system_temperature`)||this.getEntity(`temperature_average`),s=this.getEntity(`cpu_power`),c=this.getEntity(`uptime`),l=this.getEntity(`notifications_unread_alert`),u=this.getEntity(`network_interface_ip`),d=this.percentValue(n),f=this.percentValue(r),p=this.percentValue(i),m=a?.state?.toLowerCase()===`started`||a?.state===`Normal`,h=l?.state.trim()?Number(l.state):NaN,g=Number.isFinite(h)&&h>=0?h:null,_=n?.attributes?.cpu_model||(e?.model??`Multi-Core CPU`),v=this.getEntity(`ram_used`),y=v&&Number(v.state)>=0?this.numericStateText(v):void 0,b=this.attributeText(i,[`used`,`capacity_used`]),x=this.attributeText(i,[`total`,`capacity_total`]),S=this.getNetworkInterfaces(),C=S.length>0?S[0]:void 0,w=C?.speed?.state||C?.link?.attributes?.speed_mbps,T=w==null?void 0:Number(w),E=T?T>=1e3?`${T/1e3} Gbps`:`${T} Mbps`:``,D=this.rateText(C?.rx),O=this.rateText(C?.tx),k=D&&O?`↓ ${D} • ↑ ${O}`:E||`Active`,A=this.getBootDiskEntity(),j=A?.attributes,M=j?.used||j?.fs_used,N=j?.total||j?.fs_size,P=j?.device,ee=M&&N?`Flash (${M} / ${N})`:P?`Flash (${P})`:`Flash (USB)`,te=j?.filesystem?`Device: ${P||`USB`} • FS: ${j.filesystem}`:`USB Flash Boot Drive`,ne=L`
      <span class="badge ${m?`badge-online`:`badge-standby`}">
        <span class="pulse-dot"></span>
        <span>Array ${this.formatState(a)}</span>
      </span>
      ${g!==null&&g>0?L`
              <span class="badge badge-error">
                ${K(W,13)}
                <span>${g}</span>
              </span>
            `:z}
    `,F=this.getHealthSummary();return L`
      <ha-card>
        ${this.renderHeader(t,`${e?.model||`Unraid OS`} • Up ${this.formatUptime(c?.state)}`,tt,ne)}
        ${this.renderHealthSummary(F)}
        <div class="rings-grid">
          <button
            type="button"
            class="ring-card"
            ?disabled=${!n}
            style="${n?`cursor: pointer;`:``}"
            @click=${()=>n&&this.openMoreInfo(n.entity_id)}
            title="Click to view CPU details"
          >
            <span
              class="ring-gauge"
              style="--pct: ${d??0}; --ring-color: ${d===null?`var(--unraid-border)`:d>80?`var(--unraid-error)`:d>50?`var(--unraid-warning)`:`var(--unraid-online)`}"
            >
              <span class="ring-content">${d===null?`—`:`${d}%`}</span>
            </span>
            <span class="ring-label">CPU Load</span>
            <span class="ring-subtext">
              ${o?.state?`${o.state}°C`:``}${s?.state?` • ${s.state}W`:``}
            </span>
          </button>
          <button
            type="button"
            class="ring-card"
            ?disabled=${!r}
            style="${r?`cursor: pointer;`:``}"
            @click=${()=>r&&this.openMoreInfo(r.entity_id)}
            title="Click to view Memory details"
          >
            <span
              class="ring-gauge"
              style="--pct: ${f??0}; --ring-color: ${f===null?`var(--unraid-border)`:f>85?`var(--unraid-error)`:`var(--unraid-info)`}"
            >
              <span class="ring-content">${f===null?`—`:`${f}%`}</span>
            </span>
            <span class="ring-label">Memory</span>
            <span class="ring-subtext"
              >${y===void 0?f===null?`No data`:`${f}% used`:`${y} used`}</span
            >
          </button>
          <button
            type="button"
            class="ring-card"
            ?disabled=${!i}
            style="${i?`cursor: pointer;`:``}"
            @click=${()=>i&&this.openMoreInfo(i.entity_id)}
            title="Click to view Array storage details"
          >
            <span
              class="ring-gauge"
              style="--pct: ${p??0}; --ring-color: var(--unraid-accent)"
            >
              <span class="ring-content"
                >${p===null?`—`:`${p}%`}</span
              >
            </span>
            <span class="ring-label">Array Storage</span>
            <span class="ring-subtext"
              >${b&&x?`${b} / ${x}`:p===null?`No data`:`${p}% used`}</span
            >
          </button>
        </div>

        ${this.renderServiceChips()}

        ${this.config.show_system_info===!1?z:L`
                <div class="divider"></div>
                <div class="detail-grid">
                  <div class="detail-item">
                    <span class="detail-label">Processor</span>
                    <span class="detail-val" title="${_}">${_}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">OS Version</span>
                    <span class="detail-val">${e?.sw_version||`Unraid OS`}</span>
                  </div>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!c}
                    style="${c?`cursor: pointer;`:``}"
                    @click=${()=>c&&this.openMoreInfo(c.entity_id)}
                    title="Click to view Uptime details"
                  >
                    <span class="detail-label">System Uptime</span>
                    <span class="detail-val"
                      >${this.formatUptime(c?.state)}</span
                    >
                  </button>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!(C?.rx||u)}
                    style="${C?.rx||u?`cursor: pointer;`:``}"
                    @click=${()=>C?.rx?this.openMoreInfo(C.rx.entity_id):u&&this.openMoreInfo(u.entity_id)}
                    title="Click to view Network details"
                  >
                    <span class="detail-label">Primary Network</span>
                    <span
                      class="detail-val"
                      title="${C?`${C.name} • ${E}`:`Connected`}"
                    >
                      ${C?`${C.name}: `:``}${C?.ip?.state||u?.state||`Connected`}
                    </span>
                  </button>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!(C?.rx||C?.speed)}
                    style="${C?.rx||C?.speed?`cursor: pointer;`:``}"
                    @click=${()=>C?.rx?this.openMoreInfo(C.rx.entity_id):C?.speed&&this.openMoreInfo(C.speed.entity_id)}
                    title="Click to view Network traffic details"
                  >
                    <span class="detail-label">Network Traffic</span>
                    <span
                      class="detail-val"
                      title="${E?`Link Speed: ${E}`:`Network Speed`}"
                      >${k}</span
                    >
                  </button>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!A}
                    style="${A?`cursor: pointer;`:``}"
                    @click=${()=>A&&this.openMoreInfo(A.entity_id)}
                    title="Click to view Boot device details"
                  >
                    <span class="detail-label">Boot Device</span>
                    <span class="detail-val" title="${te}">${ee}</span>
                  </button>
                  <button
                    type="button"
                    class="detail-item"
                    ?disabled=${!l}
                    style="${l?`cursor: pointer;`:``}"
                    @click=${()=>l&&this.openMoreInfo(l.entity_id)}
                    title="Click to view Notifications"
                  >
                    <span class="detail-label">System Health</span>
                    <span class="detail-val">
                      ${g===null?l&&[`unknown`,`unavailable`].includes(l.state)?this.formatState(l):`No data`:g===0?`Normal • Healthy`:`${g} Active Alerts`}
                    </span>
                  </button>
                </div>
              `}
      </ha-card>
    `}},editor:At,name:`Unraid Server Overview Card`,description:`Server metrics, CPU/RAM ring gauges, and hardware health.`});function Nn(e,t){let n=e.trim(),r=n.match(/^(?:.*?\s+)?Share\s+(.+?)(?:\s+usage)?$/i);return r&&r[1]?r[1].trim():(n=n.replace(/\s+usage$/i,``).replace(/_usage$/i,``).replace(/\s+share$/i,``).replace(/_share$/i,``).trim(),n||t)}Y({tag:je,editorTag:Me,card:class extends q{static editorTag=Me;static properties={...q.properties,_searchQuery:{state:!0}};constructor(){super(),this._searchQuery=``}getShares(){let e=this.getEntities(`share_usage`),t=[];for(let n of e){let e=(n.entity_id.split(`.`)[1]||``).replace(/^.*?_share_/,``).replace(/_usage$/,``),r=Nn(n.attributes.friendly_name||e,e),i=n.attributes.color||``,a=i===`green-on`;t.push({id:e,name:r,entityId:n.entity_id,usagePct:Math.min(100,Math.max(0,Math.round(Number(n.state)||0))),used:n.attributes.used||``,total:n.attributes.total||``,free:n.attributes.free||``,isProtected:a,color:i,allocator:n.attributes.allocator})}return t.sort((e,t)=>e.name.localeCompare(t.name,void 0,{numeric:!0}))}_openMoreInfo(e){U(this,`hass-more-info`,{entityId:e})}render(){let e=this.getShares(),t=this._searchQuery?e.filter(e=>e.name.toLowerCase().includes(this._searchQuery.toLowerCase())):e,n=e.filter(e=>e.isProtected).length,r=e.length-n,i=L`
      <span class="badge ${r===0?`badge-online`:`badge-warning`}">
        ${K(r===0?rt:nt,13)}
        <span
          >${n}
          Protected${r>0?` • ${r} Unprotected`:``}</span
        >
      </span>
    `;return L`
      <ha-card>
        ${this.renderHeader(this.config.title||`User Shares`,`${e.length} configured shares`,Ke,i)}
        ${e.length>4?L`
                <div style="margin-block-end: 4px;">
                  <label for="share-filter">Filter shares</label>
                  <input
                    type="search"
                    id="share-filter"
                    placeholder="Share name"
                    style="
                    width: 100%;
                    padding: 6px 10px;
                    border-radius: 6px;
                    border: 1px solid var(--unraid-control-border);
                    background: color-mix(in srgb, var(--unraid-text) 4%, transparent);
                    color: var(--unraid-text);
                    font-size: var(--ha-font-size-m, 14px);
                    box-sizing: border-box;
                  "
                    .value=${this._searchQuery}
                    @input=${e=>this._searchQuery=e.target.value}
                  />
                </div>
              `:z}
        <div class="sr-only" role="status">
          ${t.length} of ${e.length} shares shown
        </div>
        <div class="item-list">
          ${t.length>0?t.map(e=>{let t=e.usagePct>90?`var(--unraid-error)`:e.usagePct>75?`var(--unraid-warning)`:`var(--unraid-online)`;return L`
                    <button
                      type="button"
                      class="list-row"
                      style="cursor: pointer;"
                      title="Click for details on ${e.name}"
                      @click=${()=>this._openMoreInfo(e.entityId)}
                    >
                      <span class="row-left">
                        <span
                          style="color: ${e.isProtected?`var(--unraid-accent)`:`var(--unraid-warning)`}; display: flex; align-items: center;"
                        >
                          ${K(Ke,18)}
                        </span>

                        <span
                          style="display: flex; flex-direction: column; min-width: 0;"
                        >
                          <span style="display: flex; align-items: center; gap: 6px;">
                            <span
                              style="font-weight: var(--ha-font-weight-medium, 500); font-size: var(--ha-font-size-m, 14px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
                            >
                              ${e.name}
                            </span>
                            <span
                              class="badge ${e.isProtected?`badge-online`:`badge-warning`}"
                              style="font-size: var(--ha-font-size-s, 12px); padding: 1px 6px;"
                              title="${e.isProtected?`Data protected on parity array`:`Data on pool / unprotected storage`}"
                            >
                              ${e.isProtected?`Protected`:`Unprotected`}
                            </span>
                          </span>

                          ${e.used&&e.total?L`<span
                                  style="font-size: var(--ha-font-size-s, 12px); color: var(--unraid-subtext);"
                                  >${e.used} /
                                  ${e.total}${e.free?` • ${e.free} free`:``}</span
                                >`:z}
                        </span>
                      </span>

                      <span class="row-right">
                        <span
                          style="display: flex; align-items: center; gap: 6px; width: 110px;"
                        >
                          <span
                            class="progress-bar"
                            style="height: 6px; flex: 1; display: inline-block;"
                          >
                            <span
                              class="progress-fill"
                              style="width: ${e.usagePct}%; background: ${t}; display: block;"
                            ></span>
                          </span>
                          <span
                            style="font-size: var(--ha-font-size-s, 12px); font-family: var(--ha-font-family-code, monospace); font-weight: var(--ha-font-weight-medium, 500); color: var(--unraid-text); min-width: 32px; text-align: end;"
                          >
                            ${e.usagePct}%
                          </span>
                        </span>
                      </span>
                    </button>
                  `}):L`
                  <div
                    style="text-align: center; color: var(--unraid-subtext); font-size: var(--ha-font-size-m, 14px); padding: 16px;"
                  >
                    ${e.length===0?`No user shares found`:`No shares matching filter`}
                  </div>
                `}
        </div>
      </ha-card>
    `}},editor:Mt,name:`Unraid User Shares Card`,description:`User share storage utilization, capacity allocation, and parity protection status.`}),Y({tag:Ne,editorTag:Pe,card:class extends q{static editorTag=Pe;isValidIp(e){return!!e&&![`unavailable`,`unknown`,`none`,`--`].includes(e.toLowerCase().trim())}formatSpeed(e){if(!e)return``;let t=e.toLowerCase().trim();if([`unavailable`,`unknown`,`none`,`--`].includes(t))return``;let n=Number(e);return isNaN(n)?e:n>=1e3?`${n/1e3} Gbps`:`${n} Mbps`}handleMoreInfo(e){e&&U(this,`hass-more-info`,{entityId:e})}render(){let e=this.getActiveDevice(),t=this.config.title||e?.name_by_user||e?.name||`Unraid Server`,n=this.getNetworkInterfaces(),r=this.getEntity(`network_access`),i=r?.attributes,a=i?.LAN_IPv4_ipv4||(r?.state?.startsWith(`http`)?r.state:void 0),o=i?.FQDN_LAN_ipv4,s=n.filter(e=>e.link?.state===`on`||this.isValidIp(e.ip?.state)).length,c=L`
      <span class="badge ${s>0?`badge-online`:`badge-error`}">
        <span class="pulse-dot"></span>
        <span>${s} Connected</span>
      </span>
    `;return L`
      <ha-card>
        ${this.renderHeader(this.config.title||`${t} Network`,`${e?.model||`Unraid`} • ${n.length} Interface${n.length===1?``:`s`}`,Je,c)}
        <div class="item-list">
          ${n.length>0?n.map(e=>{let t=e.link?.state===`on`||this.isValidIp(e.ip?.state),n=this.isValidIp(e.ip?.state)?e.ip.state:`--`,r=e.ip?.attributes?.mac_address||e.link?.attributes?.mac_address||``,i=e.link?.attributes?.mtu||e.ip?.attributes?.mtu||void 0,a=e.speed?.state||e.link?.attributes?.speed_mbps,o=this.formatSpeed(a==null?void 0:String(a)),s=this.rateText(e.rx)??`--`,c=this.rateText(e.tx)??`--`,l=e.rx?.attributes?.total_received||``,u=e.tx?.attributes?.total_sent||``,d=e.ip?.entity_id||e.rx?.entity_id||e.link?.entity_id;return L`
                    <button
                      type="button"
                      class="list-row network-row"
                      title="Show details for ${e.displayName}"
                      ?disabled=${!d}
                      style="cursor: pointer; flex-direction: column; align-items: stretch; gap: 8px; padding: 12px 14px;"
                      @click=${()=>this.handleMoreInfo(d)}
                    >
                      <span
                        style="display: flex; align-items: center; justify-content: space-between;"
                      >
                        <span class="row-left" style="gap: 8px;">
                          <span
                            class="badge ${t?`badge-online`:`badge-error`}"
                            style="min-width: 50px; justify-content: center;"
                          >
                            ${K(We,13)}
                            <span>${e.name}</span>
                          </span>
                          <span
                            style="font-weight: var(--ha-font-weight-medium, 500); font-size: var(--ha-font-size-m, 14px);"
                            dir="ltr"
                          >
                            ${n}
                          </span>
                        </span>

                        <span class="row-right" style="gap: 6px;">
                          ${o?L`
                                  <span
                                    class="badge"
                                    style="color: var(--unraid-text); background: color-mix(in srgb, var(--unraid-info) 12%, transparent); font-weight: var(--ha-font-weight-medium, 500); font-size: var(--ha-font-size-s, 12px);"
                                  >
                                    ${o}
                                  </span>
                                `:z}
                          <span
                            class="badge ${t?`badge-online`:`badge-standby`}"
                            style="font-size: var(--ha-font-size-s, 12px);"
                          >
                            ${t?`Up`:`Down`}
                          </span>
                        </span>
                      </span>
                      <span
                        style="display: flex; align-items: center; justify-content: space-between; font-size: var(--ha-font-size-s, 12px); color: var(--unraid-subtext); border-block-start: 1px solid var(--unraid-border, rgba(255,255,255,0.06)); padding-block-start: 6px;"
                      >
                        <span style="display: flex; align-items: center; gap: 14px;">
                          <span
                            style="display: flex; align-items: center; gap: 4px;"
                            title="${l?`Total Inbound: ${l}`:`Inbound Transfer Rate`}"
                          >
                            <span style="color: var(--unraid-online);"
                              >${K(Ue,13)}</span
                            >
                            <span
                              style="font-family: var(--ha-font-family-code, monospace); font-weight: 500;"
                              >${s}</span
                            >
                            ${l?L`<span style="font-size: var(--ha-font-size-s, 12px);">(${l})</span>`:z}
                          </span>

                          <span
                            style="display: flex; align-items: center; gap: 4px;"
                            title="${u?`Total Outbound: ${u}`:`Outbound Transfer Rate`}"
                          >
                            <span style="color: var(--unraid-info);"
                              >${K(it,13)}</span
                            >
                            <span
                              style="font-family: var(--ha-font-family-code, monospace); font-weight: 500;"
                              >${c}</span
                            >
                            ${u?L`<span style="font-size: var(--ha-font-size-s, 12px);">(${u})</span>`:z}
                          </span>
                        </span>

                        <span
                          style="display: flex; align-items: center; gap: 8px; font-size: var(--ha-font-size-s, 12px);"
                        >
                          ${i?L`<span>MTU ${i}</span>`:z}
                          ${r?L`<span style="font-family: var(--ha-font-family-code, monospace);"><bdi dir="ltr">${r}</bdi></span>`:z}
                        </span>
                      </span>
                    </button>
                  `}):L`
                  <div class="empty-state" role="status">
                    No network interfaces found. Network monitoring can be off in the integration options.
                  </div>
                `}
        </div>

        ${a||o?L`
                <div class="divider"></div>
                <div class="detail-grid">
                  ${a?L`
                          <div class="detail-item">
                            <span class="detail-label">LAN WebGUI</span>
                            <a
                              href="${a}"
                              aria-label="LAN WebGUI (opens in new tab): ${a}"
                              dir="ltr"
                              target="_blank"
                              rel="noreferrer"
                              class="detail-val"
                              style="color: var(--unraid-text); text-decoration: underline;"
                            >
                              ${a}
                            </a>
                          </div>
                        `:z}
                  ${o?L`
                          <div class="detail-item">
                            <span class="detail-label">Remote Access URL</span>
                            <a
                              href="${o}"
                              aria-label="Remote access (opens in new tab): ${o}"
                              dir="ltr"
                              target="_blank"
                              rel="noreferrer"
                              class="detail-val"
                              style="color: var(--unraid-text); text-decoration: underline;"
                            >
                              Connect FQDN
                            </a>
                          </div>
                        `:z}
                </div>
              `:z}
      </ha-card>
    `}},editor:Nt,name:`Unraid Network Card`,description:`Network interfaces, link speeds, live throughput, and IP addresses.`});var Pn={b:1,byte:1,bytes:1,kb:1e3,kib:1024,mb:1e3**2,mib:1024**2,gb:1e3**3,gib:1024**3,tb:1e3**4,tib:1024**4,pb:1e3**5,pib:1024**5};function Fn(e){let t=e.trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*([a-zA-Z]+)$/);if(!t?.[1]||!t[2])return;let n=Number(t[1]),r=Pn[t[2].toLowerCase()];if(!(!Number.isFinite(n)||n<0||r===void 0))return n*r}function In(e,t){if(e?.state){let t=Number(e.state);if(Number.isFinite(t)&&t>=0){let n=e.attributes.unit_of_measurement;if(typeof n==`string`&&n.trim()){let e=Pn[n.trim().toLowerCase()];if(e!==void 0)return t*e}else return t}}if(t?.state&&![`unknown`,`unavailable`].includes(t.state.toLowerCase())){let e=t.state.split(`/`)[0]?.trim()??``,n=Fn(e);if(n!==void 0)return n;let r=t.attributes.unit_of_measurement;if(typeof r==`string`&&r.trim()){let t=Fn(`${e} ${r}`);if(t!==void 0)return t}}}function Ln(e,t){return e.name.localeCompare(t.name,void 0,{numeric:!0,sensitivity:`base`})}var Rn=256,zn=3e5;function Bn(e){if(typeof e!=`string`)return;let t=e.trim();if(t&&!/^https?:\/\/\//i.test(t))try{let e=new URL(t);return e.protocol!==`http:`&&e.protocol!==`https:`||!e.hostname?void 0:t}catch{return}}function Vn(e){let t=e.split(`.`)[1]||``;return t.replace(/^.*?_container_restart_/,``).replace(/^.*?_docker_container_restart_/,``).replace(/^.*?_container_autostart_/,``).replace(/^.*?_docker_container_autostart_/,``).replace(/^.*?_container_update_/,``).replace(/^.*?_docker_container_update_/,``).replace(/^.*?_docker_container_/,``).replace(/^.*?_container_switch_/,``).replace(/^docker_container_/,``).replace(/^container_switch_/,``).replace(/_cpu$/,``).replace(/_memory_usage$/,``).replace(/_memory_used$/,``).replace(/_memory_percent$/,``).replace(/_memory$/,``).replace(/_docker_container$/,``).replace(/_container_switch$/,``).replace(/^.*?_container_/,``)||t}Y({tag:Te,editorTag:Ee,card:class extends q{static editorTag=Ee;static properties={...q.properties,_filter:{state:!0},_viewMode:{state:!0},_searchQuery:{state:!0},_sortBy:{state:!0},_failedIconUrls:{state:!0}};constructor(){super(),this._filter=`all`,this._viewMode=`grid`,this._searchQuery=``,this._sortBy=`default`,this._failedIconUrls=new Map}isIconFailed(e){let t=this._failedIconUrls.get(e);return t!==void 0&&Date.now()<t}markIconFailed(e){let t=Date.now(),n=this._failedIconUrls.get(e);if(n!==void 0&&t<n)return;let r=new Map;for(let[e,n]of this._failedIconUrls)n>t&&r.set(e,n);if(r.size>=Rn){let e=r.keys().next().value;e!==void 0&&r.delete(e)}r.set(e,t+zn),this._failedIconUrls=r}clearIconFailure(e){if(!this._failedIconUrls.has(e))return;let t=new Map(this._failedIconUrls);t.delete(e),this._failedIconUrls=t}renderContainerIcon(e){let t=e.isRunning?`online`:e.isPaused?`paused`:`offline`,n=!(this.config.show_icons===!1||!e.iconUrl||this.isIconFailed(e.iconUrl));return L`
      <span
        aria-hidden="true"
        class="workload-avatar ${e.isStopped?`stopped`:``}"
      >
        ${n?L`<img
                src=${e.iconUrl}
                alt=""
                loading="lazy"
                decoding="async"
                referrerpolicy="no-referrer"
                @load=${()=>this.clearIconFailure(e.iconUrl)}
                @error=${()=>this.markIconFailed(e.iconUrl)}
              />`:K(He,18)}
        <span class="status-dot ${t}"></span>
      </span>
    `}willUpdate(e){if(super.willUpdate(e),e.has(`config`)&&this.config.view_mode&&e.get(`config`)?.view_mode!==this.config.view_mode){let e=this.config.view_mode;this._viewMode=e===`grid`||e===`list`||e===`compact`?e:`grid`}if(e.has(`config`)){if(e.get(`config`)?.default_filter!==this.config.default_filter){let e=this.config.default_filter;this._filter=e&&[`all`,`running`,`paused`,`stopped`,`updates`].includes(e)?e:`all`}if(e.get(`config`)?.default_sort!==this.config.default_sort){let e=this.config.default_sort;this._sortBy=e==="default"||e===`name`||e===`cpu`||e===`ram`?e:`default`}}}async handleToggle(e,t,n){(!t||await this.confirmAction({title:`Stop container`,text:`Are you sure you want to stop container "${n}"?`,confirmText:`Stop`,destructive:!0}))&&await this.toggleEntity(e)}async handleRestart(e,t){await this.confirmAction({title:`Restart container`,text:`Are you sure you want to restart container "${t}"?`,confirmText:`Restart`,destructive:!0})&&await this.pressButton(e)}renderWebUiLink(e,t){if(!e.isRunning||!e.webUiUrl)return z;let n=`Open WebUI for ${e.name}`,r=t===`grid`?`btn-icon webui-link`:t===`compact`?`compact-btn webui-link`:`btn webui-link`,i=t===`grid`?20:t===`compact`?18:13;return L`
      <a
        class=${r}
        style=${t===`list`?`padding: 3px 8px;`:``}
        href=${e.webUiUrl}
        target="_blank"
        rel="noopener noreferrer"
        title=${n}
        aria-label=${n}
        @click=${e=>e.stopPropagation()}
      >
        ${K(Xe,i)}
        ${t===`list`?L`<span>WebUI</span>`:z}
      </a>
    `}renderPauseControl(e,t){let n=e.isPaused?e.unpause:e.isRunning?e.pause:void 0;if(!n)return z;let r=e.isPaused,i=`${r?`Resume`:`Pause`} ${e.name}`,a=t===`grid`?`btn-icon`:t===`compact`?`compact-btn`:`btn`,o=t===`grid`?20:t===`compact`?18:13;return L`
      <button
        type="button"
        class=${a}
        title=${i}
        aria-label=${i}
        ?disabled=${!e.isAvailable||n.state===`unavailable`}
        @click=${async t=>{t.stopPropagation(),(r||await this.confirmAction({title:`Pause container`,text:`Are you sure you want to pause container "${e.name}"?`,confirmText:`Pause`,destructive:!0}))&&await this.pressButton(n.entity_id)}}
      >
        ${K(r?Qe:Ze,o)}
        ${t===`list`?L`<span>${r?`Resume`:`Pause`}</span>`:z}
      </button>
    `}getContainerMetricEntities(e,t){let n=this.getEntities(e,`sensor`);if(n.length>0||!this.hass?.states)return n;let r=this.getActiveDevice(),i=r?.name?r.name.toLowerCase().replace(/[^a-z0-9]/g,`_`):void 0;return Object.values(this.hass.states).filter(e=>{if(!e.entity_id.startsWith(`sensor.`))return!1;let n=this.hass?.entities?.[e.entity_id];if(n?.platform&&n.platform!==`unraid`||r&&n?.device_id&&n.device_id!==r.id)return!1;let a=e.entity_id.split(`.`)[1]||``;return i&&!a.includes(i)?!1:a.includes(`_container_`)&&t.test(a)})}getContainers(){let e=this.getEntities(`docker_container_autostart`,`switch`),t=new Set(e.map(e=>e.entity_id)),n=this.getEntities(`docker_container`,`switch`).filter(e=>!t.has(e.entity_id)),r=this.getEntities(`docker_container_restart`,`button`),i=this.getEntities(`docker_container_pause`,`button`),a=this.getEntities(`docker_container_unpause`,`button`),o=this.getContainerMetricEntities(`container_cpu`,/_cpu$/),s=this.getContainerMetricEntities(`container_memory_usage`,/_(?:memory_usage|memory)$/),c=this.getContainerMetricEntities(`container_memory_used`,/_memory_used$/),l=this.getContainerMetricEntities(`container_memory_percent`,/_memory_percent$/),u=this.getEntities(`docker_container_update`,`update`),d=[];for(let t of n){let n=Vn(t.entity_id),f=typeof t.attributes.container_name==`string`?t.attributes.container_name:void 0,p=e=>(f?e.find(e=>e.attributes.container_name===f):void 0)??e.find(e=>Vn(e.entity_id)===n),m=this.getWorkloadLabel(t,`container_name`,n,this.config.container_labels),h=t.state===`on`||t.state===`off`,g=t.attributes.status,_=h&&typeof g==`string`&&g.toLowerCase()===`paused`,v=!_&&t.state===`on`,y=!_&&t.state===`off`,b=r.find(e=>Vn(e.entity_id)===n),x=e.find(e=>Vn(e.entity_id)===n),S=p(o),C=p(s),w=p(c),T=p(l),E=u.find(e=>Vn(e.entity_id)===n),D=T?.state&&Number.isFinite(Number(T.state))?Number(T.state):void 0;d.push({id:n,...m,isRunning:v,isPaused:_,isStopped:y,isAvailable:h,pause:i.find(e=>e.attributes.container_name===t.attributes.container_name&&typeof t.attributes.container_name==`string`),unpause:a.find(e=>e.attributes.container_name===t.attributes.container_name&&typeof t.attributes.container_name==`string`),status:_?`Paused`:v?`Running`:y?`Stopped`:this.formatState(t),switchEntityId:t.entity_id,restartEntityId:b?.entity_id,autostartEntityId:x?.entity_id,cpuPct:S?.state&&Number.isFinite(parseFloat(S.state))?parseFloat(S.state):void 0,cpuText:S&&Number.isFinite(Number(S.state))?this.hass?.formatEntityState?.(S)??`${S.state}%`:void 0,memoryUsage:C&&![`unknown`,`unavailable`].includes(C.state)?this.hass?.formatEntityState?.(C)??`${C.state}${C.attributes.unit_of_measurement?` ${C.attributes.unit_of_measurement}`:``}`:void 0,memoryBytes:In(w,C),memoryPct:D!==void 0&&D>=0?D:void 0,hasUpdate:E?.state===`on`,updateEntityId:E?.entity_id,iconUrl:Bn(t.attributes.entity_picture)??Bn(t.attributes.icon_url)??Bn(E?.attributes.entity_picture),webUiUrl:Bn(t.attributes.web_ui_url)})}return d}sortContainers(e,t,n){let r=[...e];return t===`name`?r.sort(Ln):t===`cpu`?r.sort((e,t)=>{let n=e.cpuPct!==void 0,r=t.cpuPct!==void 0;return n&&r?t.cpuPct-e.cpuPct||Ln(e,t):n===r?Ln(e,t):n?-1:1}):t===`ram`?r.sort((e,t)=>{let r=n?e.memoryBytes:e.memoryPct,i=n?t.memoryBytes:t.memoryPct,a=r!==void 0,o=i!==void 0;return a&&o?i-r||Ln(e,t):a===o?Ln(e,t):a?-1:1}):r.sort((e,t)=>e.isRunning&&!t.isRunning?-1:!e.isRunning&&t.isRunning?1:e.isPaused===t.isPaused?e.name.localeCompare(t.name):e.isPaused?-1:1)}render(){let e=this.isReadOnly(),t=this.getProtectedSet(this.config.protected_containers),n=this.getContainers(),r=n.filter(e=>e.isRunning).length,i=n.filter(e=>e.isStopped).length,a=n.filter(e=>e.isPaused).length,o=n.filter(e=>e.hasUpdate).length,s=this.getEntity(`check_container_updates`,`button`),c=n.length>4,l=c?this._searchQuery.trim().toLowerCase():``,u=n.some(e=>e.cpuPct!==void 0),d=n.some(e=>e.memoryBytes!==void 0),f=d||n.some(e=>e.memoryPct!==void 0),p=[{value:`default`,label:`Sort: Default`},{value:`name`,label:`Sort: Name (A–Z)`},...u?[{value:`cpu`,label:`Sort: CPU (high–low)`}]:[],...f?[{value:`ram`,label:`Sort: RAM (high–low)`}]:[]],m=p.some(e=>e.value===this._sortBy)?this._sortBy:`default`,h=this.sortContainers(n.filter(e=>!(this._filter===`running`&&!e.isRunning||this._filter===`stopped`&&!e.isStopped||this._filter===`paused`&&!e.isPaused||this._filter===`updates`&&!e.hasUpdate||l&&!e.name.toLowerCase().includes(l)&&!e.rawName.toLowerCase().includes(l))),m,d),g=L`
      <span class="badge ${r>0?`badge-online`:`badge-standby`}">
        ${r} Running
      </span>
      ${o>0?L`
              <span class="badge badge-warning">
                ${K(W,12)}
                <span>${o} Updates</span>
              </span>
            `:z}
    `;return L`
      <ha-card>
        ${this.renderHeader(this.config.title||`Docker Containers`,`${r} running • ${a} paused • ${i} stopped`,He,g)}
        <div
          style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;"
        >
          <div
            class="tab-strip ha-scrollbar"
            role="group"
            aria-label="Container status filter"
            @touchstart=${this.tabStripTouchListener}
            @touchmove=${this.tabStripTouchListener}
            @touchend=${this.tabStripTouchListener}
            @touchcancel=${this.tabStripTouchListener}
          >
            <button
              type="button"
              class="tab-btn ${this._filter===`all`?`active`:``}"
              aria-pressed=${this._filter===`all`}
              @click=${()=>this._filter=`all`}
            >
              All (${n.length})
            </button>
            <button
              type="button"
              class="tab-btn ${this._filter===`running`?`active`:``}"
              aria-pressed=${this._filter===`running`}
              @click=${()=>this._filter=`running`}
            >
              Running (${r})
            </button>
            <button
              type="button"
              class="tab-btn ${this._filter===`paused`?`active`:``}"
              aria-pressed=${this._filter===`paused`}
              @click=${()=>this._filter=`paused`}
            >
              Paused (${a})
            </button>
            <button
              type="button"
              class="tab-btn ${this._filter===`stopped`?`active`:``}"
              aria-pressed=${this._filter===`stopped`}
              @click=${()=>this._filter=`stopped`}
            >
              Stopped (${i})
            </button>
            ${o>0||this._filter===`updates`?L`
                    <button
                      type="button"
                      class="tab-btn ${this._filter===`updates`?`active`:``}"
                      aria-pressed=${this._filter===`updates`}
                      @click=${()=>this._filter=`updates`}
                    >
                      Updates (${o})
                    </button>
                  `:z}
          </div>

          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            ${!e&&s?L`
                    <button
                      type="button"
                      class="btn"
                      title="Check for updates"
                      @click=${()=>this.pressButton(s.entity_id)}
                    >
                      Check Updates
                    </button>
                  `:z}
            <div class="view-switcher" role="group" aria-label="View mode">
              <button
                type="button"
                class="view-mode-btn ${this._viewMode===`grid`?`active`:``}"
                title="Grid view"
                aria-label="Grid view"
                aria-pressed=${this._viewMode===`grid`}
                @click=${()=>this._viewMode=`grid`}
              >
                ${K(st,18)}
              </button>
              <button
                type="button"
                class="view-mode-btn ${this._viewMode===`list`?`active`:``}"
                title="List view"
                aria-label="List view"
                aria-pressed=${this._viewMode===`list`}
                @click=${()=>this._viewMode=`list`}
              >
                ${K(ct,18)}
              </button>
              <button
                type="button"
                class="view-mode-btn ${this._viewMode===`compact`?`active`:``}"
                title="Compact view"
                aria-label="Compact view"
                aria-pressed=${this._viewMode===`compact`}
                @click=${()=>this._viewMode=`compact`}
              >
                ${K(ot,18)}
              </button>
            </div>
          </div>
        </div>
        ${c||n.length>0?L`
                <div class="workload-controls">
                  ${c?L`
                          <div class="workload-search">
                            <label for="docker-search" class="sr-only"
                              >Search Docker containers</label
                            >
                            <input
                              id="docker-search"
                              type="search"
                              class="search-input"
                              placeholder="Search containers..."
                              .value=${this._searchQuery}
                              @input=${e=>{this._searchQuery=e.target.value}}
                            />
                          </div>
                        `:z}
                  ${n.length>0?L`
                          <label for="docker-sort" class="sr-only"
                            >Sort containers</label
                          >
                          <select
                            id="docker-sort"
                            class="toolbar-select"
                            aria-label="Sort containers"
                            .value=${m}
                            @change=${e=>{this._sortBy=e.target.value}}
                          >
                            ${p.map(e=>L`
                                <option
                                  value=${e.value}
                                  ?selected=${e.value===m}
                                >
                                  ${e.label}
                                </option>
                              `)}
                          </select>
                        `:z}
                </div>
              `:z}
        <div class="sr-only" role="status" aria-live="polite">
          Showing ${h.length} of ${n.length} containers
        </div>
        ${h.length===0?L`<div class="empty-state">
                ${n.length===0?`No Docker containers found. Docker monitoring can be off in the integration options.`:l?`No matching containers`:this._filter===`updates`?`No container updates available`:`No ${this._filter} containers`}
              </div>`:z}
        ${this._viewMode===`grid`?L`
                <div class="container-grid">
                  ${h.map(n=>{let r=t.has(n.rawName.trim());return L`
                      <div class="container-tile">
                        <button
                          type="button"
                          class="tile-main"
                          title="${n.rawName}"
                          aria-label="Show details for ${n.name}, ${n.status}"
                          @click=${()=>this.openMoreInfo(n.switchEntityId)}
                        >
                          ${this.renderContainerIcon(n)}
                          <span class="workload-label">
                            <span class="tile-name" title="${n.rawName}"
                              >${n.name}</span
                            >
                            <span class="workload-status">${n.status}</span>
                          </span>
                        </button>
                        <div style="display: flex; align-items: center; gap: 4px;">
                          ${n.hasUpdate?L`<span style="color: var(--unraid-warning);"
                                  >${K(W,20)}</span
                                >`:z}
                          ${r?L`
                                  <span
                                    class="protected-indicator"
                                    title="Protected workload"
                                  >
                                    ${K(G,16)}
                                    <span class="sr-only">Protected</span>
                                  </span>
                                `:z}
                          ${this.renderWebUiLink(n,`grid`)}
                          ${!e&&!r?L`
                                  ${this.renderPauseControl(n,`grid`)}
                                  ${n.restartEntityId?L`
                                          <button
                                            type="button"
                                            class="btn-icon"
                                            style="padding: 2px;"
                                            title="Restart ${n.name}"
                                            aria-label="Restart ${n.name}"
                                            ?disabled=${!n.isAvailable||n.isPaused}
                                            @click=${e=>{e.stopPropagation(),this.handleRestart(n.restartEntityId,n.name)}}
                                          >
                                            ${K(et,20)}
                                          </button>
                                        `:z}
                                  <button
                                    type="button"
                                    class="btn-icon"
                                    style="padding: 4px;"
                                    title="${n.isRunning||n.isPaused?`Stop`:`Start`} ${n.name}"
                                    aria-label="${n.isRunning||n.isPaused?`Stop`:`Start`} ${n.name}"
                                    ?disabled=${!n.isAvailable}
                                    @click=${e=>{e.stopPropagation(),this.handleToggle(n.switchEntityId,n.isRunning||n.isPaused,n.name)}}
                                  >
                                    ${K($e,20)}
                                  </button>
                                `:z}
                        </div>
                      </div>
                    `})}
                </div>
              `:this._viewMode===`compact`?L`
                  <div class="compact-list">
                    ${h.map(n=>{let r=t.has(n.rawName.trim());return L`
                        <div class="compact-row">
                          <button
                            type="button"
                            class="compact-name-button"
                            title="${n.rawName}"
                            aria-label="Show details for ${n.name}, ${n.status}"
                            @click=${()=>this.openMoreInfo(n.switchEntityId)}
                          >
                            ${this.renderContainerIcon(n)}
                            <span class="tile-name" title="${n.rawName}"
                              >${n.name}</span
                            >
                            ${n.cpuText?L`<span class="compact-meta">${n.cpuText}</span>`:z}
                            ${n.memoryUsage?L`<span class="compact-meta">${n.memoryUsage}</span>`:z}
                          </button>
                          <div class="compact-actions">
                            ${n.hasUpdate?L`<span
                                    style="color: var(--unraid-warning); display: inline-flex;"
                                    title="Update available"
                                    >${K(W,16)}<span
                                      class="sr-only"
                                      >Update available</span
                                    ></span
                                  >`:z}
                            ${r?L`
                                    <span
                                      class="protected-indicator"
                                      title="Protected workload"
                                    >
                                      ${K(G,16)}
                                      <span class="sr-only">Protected</span>
                                    </span>
                                  `:z}
                            ${this.renderWebUiLink(n,`compact`)}
                            ${!e&&!r?L`
                                    ${this.renderPauseControl(n,`compact`)}
                                    ${n.restartEntityId?L`
                                            <button
                                              type="button"
                                              class="compact-btn"
                                              title="Restart ${n.name}"
                                              aria-label="Restart ${n.name}"
                                              ?disabled=${!n.isAvailable||n.isPaused}
                                              @click=${e=>{e.stopPropagation(),this.handleRestart(n.restartEntityId,n.name)}}
                                            >
                                              ${K(et,18)}
                                            </button>
                                          `:z}
                                    <button
                                      type="button"
                                      class="compact-btn"
                                      title="${n.isRunning||n.isPaused?`Stop`:`Start`} ${n.name}"
                                      aria-label="${n.isRunning||n.isPaused?`Stop`:`Start`} ${n.name}"
                                      ?disabled=${!n.isAvailable}
                                      @click=${e=>{e.stopPropagation(),this.handleToggle(n.switchEntityId,n.isRunning||n.isPaused,n.name)}}
                                    >
                                      ${K($e,18)}
                                    </button>
                                  `:z}
                          </div>
                        </div>
                      `})}
                  </div>
                `:L`
                <div class="item-list">
                  ${h.map(n=>{let r=t.has(n.rawName.trim());return L`
                      <div class="list-row">
                        <div class="row-left">
                          <button
                            type="button"
                            class="workload-name-button"
                            title="${n.rawName}"
                            aria-label="Show details for ${n.name}, ${n.status}"
                            @click=${()=>this.openMoreInfo(n.switchEntityId)}
                          >
                            ${this.renderContainerIcon(n)}
                            <span class="workload-label">
                              <span class="tile-name" title="${n.rawName}"
                                >${n.name}</span
                              >
                              <span class="workload-status">${n.status}</span>
                            </span>
                          </button>
                          ${n.cpuPct===void 0?z:L`<span
                                  style="font-size: var(--ha-font-size-s, 12px); color: var(--unraid-subtext);"
                                  >${n.cpuText} CPU</span
                                >`}
                          ${n.memoryUsage?L`<span
                                  style="font-size: var(--ha-font-size-s, 12px); color: var(--unraid-subtext);"
                                  >${n.memoryUsage}</span
                                >`:z}
                        </div>
                        <div class="row-right">
                          ${n.hasUpdate?L`
                                  <span class="badge badge-warning"
                                    >Update Available</span
                                  >
                                `:z}
                          ${r?L`
                                  <span
                                    class="badge protected-badge"
                                    title="Protected workload"
                                  >
                                    ${K(G,14)}
                                    <span>Protected</span>
                                  </span>
                                `:z}
                          ${this.renderWebUiLink(n,`list`)}
                          ${!e&&!r?L`
                                  ${this.renderPauseControl(n,`list`)}
                                  ${n.restartEntityId?L`
                                          <button
                                            type="button"
                                            class="btn"
                                            style="padding: 3px 8px;"
                                            aria-label="Restart ${n.name}"
                                            ?disabled=${!n.isAvailable||n.isPaused}
                                            @click=${()=>void this.handleRestart(n.restartEntityId,n.name)}
                                          >
                                            ${K(et,13)}
                                            <span>Restart</span>
                                          </button>
                                        `:z}
                                  <button
                                    type="button"
                                    class="btn ${n.isRunning||n.isPaused?`btn`:`btn-primary`}"
                                    style="padding: 3px 8px;"
                                    aria-label="${n.isRunning||n.isPaused?`Stop`:`Start`} ${n.name}"
                                    ?disabled=${!n.isAvailable}
                                    @click=${()=>void this.handleToggle(n.switchEntityId,n.isRunning||n.isPaused,n.name)}
                                  >
                                    ${K($e,13)}
                                    <span>${n.isRunning||n.isPaused?`Stop`:`Start`}</span>
                                  </button>
                                `:z}
                        </div>
                      </div>
                    `})}
                </div>
              `}
      </ha-card>
    `}},editor:Pt,name:`Unraid Docker Containers Card`,description:`Monitor, start, pause, resume, stop, restart, and update Docker containers in grid, list, or compact view.`});function Hn(e,t){if(!e||e===`unavailable`||e===`unknown`)return null;let n=e.trim();if(!n)return null;if(/[a-zA-Z]/.test(n))return n.replace(/(\b(?:minute|minutes|hour|hours|sec|second|seconds|min|mins)\b.*)\s+min$/i,`$1`);let r=Number(n);if(Number.isFinite(r)){let e=typeof t?.unit_of_measurement==`string`?t.unit_of_measurement.toLowerCase():``,n=r;n=Math.round(e===`s`||e===`sec`||e===`seconds`?r/60:r);let i=Math.floor(n/60),a=n%60;return i>0?a>0?`${i} hour${i>1?`s`:``} ${a} minute${a>1?`s`:``}`:`${i} hour${i>1?`s`:``}`:`${a} minute${a===1?``:`s`}`}return n}Y({tag:De,editorTag:Oe,card:class extends q{static editorTag=Oe;render(){let e=this.getEntity(`ups_status`),t=this.getEntity(`ups_battery`),n=this.getEntity(`ups_load`),r=this.getEntity(`ups_runtime`),i=this.getEntity(`ups_power`),a=this.getEntity(`ups_output_voltage`),o=this.getEntity(`ups_battery_health`),s=!!(e&&e.state!==`unavailable`&&e.state!==`unknown`),c=s&&e?e.state:e?.state||`Unavailable`,l=s&&c.toLowerCase().includes(`online`),u=s&&(c.toLowerCase().includes(`battery`)||c.toLowerCase().includes(`discharge`)),d=!s||c===`Unavailable`||c===`unavailable`,f=this.percentValue(t),p=this.percentValue(n),m=i&&i.state!==`unavailable`&&i.state!==`unknown`&&i?`${i.state} W`:null,h=Hn(r?.state,r?.attributes),g=a&&a.state!==`unavailable`&&a.state!==`unknown`&&a?`${a.state} V`:null,_=o&&o.state!==`unavailable`&&o.state!==`unknown`&&o?o.state:null,v=L`
      <span
        class="badge ${d?`badge-standby`:l?`badge-online`:u?`badge-warning`:`badge-error`}"
      >
        ${d?z:L`<span class="pulse-dot"></span>`}
        <span>${d?`Unavailable`:c}</span>
      </span>
    `;return L`
      <ha-card>
        ${this.renderHeader(this.config.title||`UPS Power & Battery`,e?.attributes?.model||`Uninterruptible Power Supply`,Ge,v)}
        <div class="rings-grid two">
          <button
            type="button"
            class="ring-card"
            ?disabled=${!t}
            style="${t?`cursor: pointer;`:``}"
            @click=${()=>t&&this.openMoreInfo(t.entity_id)}
            title="Click to view Battery details"
          >
            <span
              class="ring-gauge"
              style="--pct: ${f??0}; --ring-color: ${f===null?`var(--unraid-border)`:f<20?`var(--unraid-error)`:f<50?`var(--unraid-warning)`:`var(--unraid-online)`}"
            >
              <span class="ring-content"
                >${f===null?`—`:`${f}%`}</span
              >
            </span>
            <span class="ring-label">Battery Level</span>
            <span class="ring-subtext"
              >${h?`${h} left`:f===null?`No Data`:`Healthy`}</span
            >
          </button>
          <button
            type="button"
            class="ring-card"
            ?disabled=${!n}
            style="${n?`cursor: pointer;`:``}"
            @click=${()=>n&&this.openMoreInfo(n.entity_id)}
            title="Click to view Load details"
          >
            <span
              class="ring-gauge"
              style="--pct: ${p??0}; --ring-color: ${p===null?`var(--unraid-border)`:p>80?`var(--unraid-error)`:p>50?`var(--unraid-warning)`:`var(--unraid-info)`}"
            >
              <span class="ring-content"
                >${p===null?`—`:`${p}%`}</span
              >
            </span>
            <span class="ring-label">UPS Load</span>
            <span class="ring-subtext"
              >${m||(p===null?`No Data`:`${p}% capacity`)}</span
            >
          </button>
        </div>

        <div class="divider"></div>
        <div class="detail-grid">
          <button
            type="button"
            class="detail-item"
            ?disabled=${!r}
            style="${r?`cursor: pointer;`:``}"
            @click=${()=>r&&this.openMoreInfo(r.entity_id)}
            title="Click to view Runtime details"
          >
            <span class="detail-label">Runtime Remaining</span>
            <span class="detail-val">${h||`—`}</span>
          </button>
          <button
            type="button"
            class="detail-item"
            ?disabled=${!i}
            style="${i?`cursor: pointer;`:``}"
            @click=${()=>i&&this.openMoreInfo(i.entity_id)}
            title="Click to view Power details"
          >
            <span class="detail-label">Power Consumption</span>
            <span class="detail-val">${m||`—`}</span>
          </button>
          <button
            type="button"
            class="detail-item"
            ?disabled=${!a}
            style="${a?`cursor: pointer;`:``}"
            @click=${()=>a&&this.openMoreInfo(a.entity_id)}
            title="Click to view Voltage details"
          >
            <span class="detail-label">Output Voltage</span>
            <span class="detail-val">${g||`—`}</span>
          </button>
          <button
            type="button"
            class="detail-item"
            ?disabled=${!o}
            style="${o?`cursor: pointer;`:``}"
            @click=${()=>o&&this.openMoreInfo(o.entity_id)}
            title="Click to view Battery Health details"
          >
            <span class="detail-label">Battery Health</span>
            <span class="detail-val">${_||`—`}</span>
          </button>
        </div>
      </ha-card>
    `}},editor:Ft,name:`Unraid Power & UPS Card`,description:`Monitor UPS battery level, power draw in Watts, load %, and estimated runtime.`});var Un=[/^.*?_vm_reboot_/,/^vm_reboot_/,/^.*?_reboot_vm_/,/^reboot_vm_/,/^.*?_vm_pause_/,/^vm_pause_/,/^.*?_pause_vm_/,/^pause_vm_/,/^.*?_vm_resume_/,/^vm_resume_/,/^.*?_resume_vm_/,/^resume_vm_/,/^.*?_virtual_machine_status_/,/^virtual_machine_status_/,/^.*?_virtual_machine_/,/^virtual_machine_/,/^.*?_vm_/,/^vm_/];function Wn(e){let t=e.split(`.`)[1]||``,n=t;for(let e of Un)if(e.test(n)){n=n.replace(e,``);break}return n=n.replace(/_status$/,``).replace(/_virtual_machine$/,``),n||t}function Gn(e){return e.trim().toLowerCase().replace(/[^a-z0-9]+/g,`_`).replace(/^_|_$/g,``)}function Kn(e,t,n){let r=typeof t.attributes.vm_name==`string`&&t.attributes.vm_name.trim()?t.attributes.vm_name.trim():void 0;if(r){let t=e.find(e=>typeof e.attributes.vm_name==`string`&&e.attributes.vm_name.trim()===r);if(t)return t}let i=e.find(e=>Wn(e.entity_id)===n);if(i)return i;if(r){let t=Gn(r);if(t&&t!==n)return e.find(e=>Wn(e.entity_id)===t)}}Y({tag:ke,editorTag:Ae,card:class extends q{static editorTag=Ae;static properties={...q.properties,_filter:{state:!0},_sort:{state:!0},_viewMode:{state:!0},_searchQuery:{state:!0}};constructor(){super(),this._filter=`all`,this._sort=`default`,this._viewMode=`list`,this._searchQuery=``}willUpdate(e){if(super.willUpdate(e),e.has(`config`)){let t=e.get(`config`);if(t?.default_filter!==this.config.default_filter){let e=this.config.default_filter;this._filter=e===`running`||e===`paused`||e===`stopped`?e:`all`}if(t?.default_sort!==this.config.default_sort&&(this._sort=this.config.default_sort===`name`?`name`:`default`),t?.view_mode!==this.config.view_mode){let e=this.config.view_mode;this._viewMode=e===`grid`||e===`list`||e===`compact`?e:`list`}}}async handleToggle(e,t,n){(!t||await this.confirmAction({title:`Shut down virtual machine`,text:`Are you sure you want to shut down virtual machine "${n}"?`,confirmText:`Shut down`,destructive:!0}))&&await this.toggleEntity(e)}async handlePause(e,t){await this.confirmAction({title:`Pause virtual machine`,text:`Are you sure you want to pause virtual machine "${t}"?`,confirmText:`Pause`,destructive:!0})&&await this.pressButton(e)}async handleReboot(e,t){await this.confirmAction({title:`Reboot virtual machine`,text:`Are you sure you want to reboot virtual machine "${t}"?`,confirmText:`Reboot`,destructive:!0})&&await this.pressButton(e)}renderPauseControl(e,t){let n=e.isPaused?e.resumeEntity:e.isRunning?e.pauseEntity:void 0;if(!n)return z;let r=e.isPaused,i=`${r?`Resume`:`Pause`} ${e.name}`,a=t===`grid`?`btn-icon`:t===`compact`?`btn-compact`:`btn`,o=t===`grid`?20:t===`compact`?18:13;return L`
      <button
        type="button"
        class=${a}
        style=${t===`list`?`padding: 3px 8px;`:``}
        title=${i}
        aria-label=${i}
        ?disabled=${!e.isAvailable||n.state===`unavailable`}
        @click=${async t=>{t.stopPropagation(),r?await this.pressButton(n.entity_id):await this.handlePause(n.entity_id,e.name)}}
      >
        ${K(r?Qe:Ze,o)}
        ${t===`list`?L`<span>${r?`Resume`:`Pause`}</span>`:z}
      </button>
    `}renderVmActions(e,t,n,r){let i=t===`grid`?`btn-icon`:t===`compact`?`btn-compact`:`btn`,a=t===`grid`?20:t===`compact`?18:13,o=`${e.isRunning?`Stop`:`Start`} ${e.name}`;return L`
      ${r?t===`list`?L`
                <span class="badge protected-badge" title="Protected workload">
                  ${K(G,14)}
                  <span>Protected</span>
                </span>
              `:L`
                <span class="protected-indicator" title="Protected workload">
                  ${K(G,16)}
                  <span class="sr-only">Protected</span>
                </span>
              `:z}
      ${!n&&!r?L`
              ${this.renderPauseControl(e,t)}
              ${e.rebootEntityId?L`
                      <button
                        type="button"
                        class=${i}
                        style=${t===`list`?`padding: 3px 8px;`:``}
                        title="Reboot ${e.name}"
                        aria-label="Reboot ${e.name}"
                        ?disabled=${!e.isRunning}
                        @click=${t=>{t.stopPropagation(),this.handleReboot(e.rebootEntityId,e.name)}}
                      >
                        ${K(et,a)}
                        ${t===`list`?L`<span>Reboot</span>`:z}
                      </button>
                    `:z}
              <button
                type="button"
                class=${t===`list`?`btn ${e.isRunning?`btn`:`btn-primary`}`:i}
                style=${t===`list`?`padding: 3px 8px;`:``}
                title=${o}
                aria-label=${o}
                ?disabled=${!e.isRunning&&!e.isStopped}
                @click=${t=>{t.stopPropagation(),this.handleToggle(e.switchEntityId,e.isRunning,e.name)}}
              >
                ${K($e,a)}
                ${t===`list`?L`<span>${e.isRunning?`Stop`:`Start`}</span>`:z}
              </button>
            `:z}
    `}getVms(){let e=this.getEntities(`virtual_machine`,`switch`),t=this.getEntities(`virtual_machine_status`,`sensor`),n=this.getEntities(`vm_pause`,`button`),r=this.getEntities(`vm_resume`,`button`),i=this.getEntities(`vm_reboot`,`button`),a=[];for(let o of e){let e=Wn(o.entity_id),s=this.getWorkloadLabel(o,`vm_name`,e,this.config.vm_labels),c=Kn(t,o,e),l=o.state===`on`||o.state===`off`,u=c?.state?.toLowerCase(),d=typeof o.attributes.state==`string`?o.attributes.state.toLowerCase():void 0,f=l&&(u===`paused`||d===`paused`),p=!f&&o.state===`on`,m=!f&&o.state===`off`,h=f?c&&this.hass?.formatEntityState?this.hass.formatEntityState(c):`Paused`:c?this.formatState(c):p?`Running`:m?`Stopped`:this.formatState(o),g=Kn(n,o,e),_=Kn(r,o,e),v=Kn(i,o,e);a.push({id:e,...s,isRunning:p,isPaused:f,isStopped:m,isAvailable:l,status:h,switchEntityId:o.entity_id,pauseEntity:g,resumeEntity:_,rebootEntityId:v?.entity_id})}let o=e=>e.isRunning?0:e.isPaused?1:e.isStopped?2:3;return a.sort((e,t)=>{if(this._sort!==`name`){let n=o(e)-o(t);if(n!==0)return n}let n=e.name.localeCompare(t.name,void 0,{numeric:!0,sensitivity:`base`});return n===0?e.id.localeCompare(t.id):n})}render(){let e=this.isReadOnly(),t=this.getProtectedSet(this.config.protected_vms),n=this.getVms(),r=n.filter(e=>e.isRunning).length,i=n.filter(e=>e.isPaused).length,a=n.filter(e=>e.isStopped).length,o=this._searchQuery.trim(),s=o.toLowerCase(),c=n.filter(e=>(this._filter===`running`?e.isRunning:this._filter===`paused`?e.isPaused:this._filter!==`stopped`||e.isStopped)?!s||e.name.toLowerCase().includes(s)||e.rawName.toLowerCase().includes(s):!1),l=L`
      <span class="badge ${r>0?`badge-online`:`badge-standby`}">
        ${r} Running
      </span>
    `,u=i>0?`${r} running • ${i} paused • ${a} stopped`:`${r} running of ${n.length} VMs`;return L`
      <ha-card>
        ${this.renderHeader(this.config.title||`Virtual Machines`,u,Ye,l)}

        <div class="workload-toolbar">
          <div
            class="tab-strip ha-scrollbar"
            role="group"
            aria-label="Virtual machine status filter"
            @touchstart=${this.tabStripTouchListener}
            @touchmove=${this.tabStripTouchListener}
            @touchend=${this.tabStripTouchListener}
            @touchcancel=${this.tabStripTouchListener}
          >
            <button
              type="button"
              class="tab-btn ${this._filter===`all`?`active`:``}"
              aria-pressed=${this._filter===`all`}
              @click=${()=>this._filter=`all`}
            >
              All (${n.length})
            </button>
            <button
              type="button"
              class="tab-btn ${this._filter===`running`?`active`:``}"
              aria-pressed=${this._filter===`running`}
              @click=${()=>this._filter=`running`}
            >
              Running (${r})
            </button>
            ${i>0||this._filter===`paused`?L`
                    <button
                      type="button"
                      class="tab-btn ${this._filter===`paused`?`active`:``}"
                      aria-pressed=${this._filter===`paused`}
                      @click=${()=>this._filter=`paused`}
                    >
                      Paused (${i})
                    </button>
                  `:z}
            <button
              type="button"
              class="tab-btn ${this._filter===`stopped`?`active`:``}"
              aria-pressed=${this._filter===`stopped`}
              @click=${()=>this._filter=`stopped`}
            >
              Stopped (${a})
            </button>
          </div>

          <div class="toolbar-controls">
            <label for="vm-sort" class="sr-only">Sort virtual machines</label>
            <select
              id="vm-sort"
              class="sort-select"
              .value=${this._sort}
              @change=${e=>{let t=e.target.value;this._sort=t===`name`?`name`:`default`}}
            >
              <option value="default">Status</option>
              <option value="name">Name A–Z</option>
            </select>
            <div class="view-switcher" role="group" aria-label="View mode">
              <button
                type="button"
                class="view-btn ${this._viewMode===`grid`?`active`:``}"
                title="Grid view"
                aria-label="Grid view"
                aria-pressed=${this._viewMode===`grid`}
                @click=${()=>this._viewMode=`grid`}
              >
                ${K(st,18)}
              </button>
              <button
                type="button"
                class="view-btn ${this._viewMode===`list`?`active`:``}"
                title="List view"
                aria-label="List view"
                aria-pressed=${this._viewMode===`list`}
                @click=${()=>this._viewMode=`list`}
              >
                ${K(ct,18)}
              </button>
              <button
                type="button"
                class="view-btn ${this._viewMode===`compact`?`active`:``}"
                title="Compact view"
                aria-label="Compact view"
                aria-pressed=${this._viewMode===`compact`}
                @click=${()=>this._viewMode=`compact`}
              >
                ${K(ot,18)}
              </button>
            </div>
          </div>
        </div>

        ${n.length>4?L`
                <div class="workload-search">
                  <label for="vm-search" class="sr-only">
                    Search virtual machines
                  </label>
                  <input
                    id="vm-search"
                    type="search"
                    placeholder="Search virtual machines"
                    .value=${this._searchQuery}
                    @input=${e=>{this._searchQuery=e.target.value}}
                  />
                </div>
                <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
                  ${c.length} of ${n.length} virtual machines shown
                </div>
              `:z}

        ${c.length===0?L`<div class="empty-state" role="status">
                ${n.length===0?`No virtual machines found. VM monitoring can be off in the integration options.`:o?`No virtual machines match "${o}"`:`No ${this._filter} virtual machines`}
              </div>`:this._viewMode===`grid`?L`
                  <div class="container-grid">
                    ${c.map(n=>{let r=t.has(n.rawName.trim()),i=n.isRunning?`online`:n.isPaused?`paused`:`offline`;return L`
                        <div class="container-tile">
                          <button
                            type="button"
                            class="tile-main"
                            title="${n.rawName}"
                            aria-label="Show details for ${n.name}, ${n.status}"
                            @click=${()=>this.openMoreInfo(n.switchEntityId)}
                          >
                            <span
                              aria-hidden="true"
                              class="status-dot ${i}"
                            ></span>
                            <span class="workload-label">
                              <span class="vm-name" title="${n.rawName}">${n.name}</span>
                              <span class="workload-status">${n.status}</span>
                            </span>
                          </button>
                          <div style="display: flex; align-items: center; gap: 4px;">
                            ${this.renderVmActions(n,`grid`,e,r)}
                          </div>
                        </div>
                      `})}
                  </div>
                `:this._viewMode===`compact`?L`
                    <div class="compact-list">
                      ${c.map(n=>{let r=t.has(n.rawName.trim()),i=n.isRunning?`online`:n.isPaused?`paused`:`offline`;return L`
                          <div class="compact-row">
                            <button
                              type="button"
                              class="compact-main"
                              title="${n.rawName}"
                              aria-label="Show details for ${n.name}, ${n.status}"
                              @click=${()=>this.openMoreInfo(n.switchEntityId)}
                            >
                              <span
                                aria-hidden="true"
                                class="status-dot ${i}"
                              ></span>
                              <span class="vm-name" title="${n.rawName}">${n.name}</span>
                              <span class="compact-status">${n.status}</span>
                            </button>
                            <div class="compact-actions">
                              ${this.renderVmActions(n,`compact`,e,r)}
                            </div>
                          </div>
                        `})}
                    </div>
                  `:L`
                    <div class="item-list">
                      ${c.map(n=>{let r=t.has(n.rawName.trim()),i=n.isRunning?`online`:n.isPaused?`paused`:`offline`;return L`
                          <div class="list-row">
                            <div class="row-left">
                              <button
                                type="button"
                                class="workload-name-button"
                                title="${n.rawName}"
                                aria-label="Show details for ${n.name}, ${n.status}"
                                @click=${()=>this.openMoreInfo(n.switchEntityId)}
                              >
                                <span
                                  aria-hidden="true"
                                  class="status-dot ${i}"
                                ></span>
                                <span class="workload-label">
                                  <span class="vm-name" title="${n.rawName}"
                                    >${n.name}</span
                                  >
                                  <span class="workload-status">${n.status}</span>
                                </span>
                              </button>
                            </div>
                            <div class="row-right">
                              ${this.renderVmActions(n,`list`,e,r)}
                            </div>
                          </div>
                        `})}
                    </div>
                  `}
      </ha-card>
    `}},editor:It,name:`Unraid Virtual Machines Card`,description:`Monitor, start, pause, resume, stop, and reboot Unraid virtual machines in grid, list, or compact view.`});var qn=[{id:`overview`,label:`Overview`,icon:tt},{id:`storage`,label:`Storage & Disks`,icon:qe},{id:`shares`,label:`Shares`,icon:Ke},{id:`network`,label:`Network`,icon:Je},{id:`docker`,label:`Docker`,icon:He},{id:`ups`,label:`UPS Power`,icon:Ge},{id:`vms`,label:`VMs`,icon:Ye}];Y({tag:Fe,editorTag:Ie,card:class extends q{static editorTag=Ie;static properties={...q.properties,_activeTab:{state:!0},_selectedServer:{state:!0}};_lastConfigServer;constructor(){super(),this._activeTab=`overview`,this._selectedServer=void 0,this._lastConfigServer=void 0}willUpdate(e){super.willUpdate(e),e.has(`config`)&&this.config.server!==this._lastConfigServer&&(this._lastConfigServer=this.config.server,this._selectedServer=void 0)}resolveSelectedDevice(){let e=this.getUnraidDevices();if(e.length!==0){if(this._selectedServer){let t=e.find(e=>e.id===this._selectedServer);if(t)return t}return this.getActiveDevice()}}handleServerChange=e=>{let t=e.currentTarget;t&&(this._selectedServer=t.value||void 0)};selectTab(e){this._activeTab=e;let t=this.renderRoot.querySelectorAll(`button[role="tab"]`),n;for(let r of t){let t=r.id===`tab-${e}`;r.tabIndex=t?0:-1,t&&(n=r)}n?.scrollIntoView?.({block:`nearest`,inline:`nearest`})}handleNavigateTab=e=>{let t=e.detail?.tab;t&&qn.some(e=>e.id===t)&&(e.stopPropagation(),this.selectTab(t))};renderActivePanel(e){let t={...this.config,embedded:!0,...e?{server:e}:{}};switch(this._activeTab){case`overview`:return L`<unraid-server-card
          .hass=${this.hass}
          .config=${{...t,type:`custom:unraid-server-card`}}
        ></unraid-server-card>`;case`storage`:return L`<unraid-storage-card
          .hass=${this.hass}
          .config=${{...t,type:`custom:unraid-storage-card`}}
        ></unraid-storage-card>`;case`shares`:return L`<unraid-shares-card
          .hass=${this.hass}
          .config=${{...t,type:`custom:unraid-shares-card`}}
        ></unraid-shares-card>`;case`network`:return L`<unraid-network-card
          .hass=${this.hass}
          .config=${{...t,type:`custom:unraid-network-card`}}
        ></unraid-network-card>`;case`docker`:return L`<unraid-docker-card
          .hass=${this.hass}
          .config=${{...t,type:`custom:unraid-docker-card`}}
        ></unraid-docker-card>`;case`ups`:return L`<unraid-ups-card
          .hass=${this.hass}
          .config=${{...t,type:`custom:unraid-ups-card`}}
        ></unraid-ups-card>`;case`vms`:return L`<unraid-vm-card
          .hass=${this.hass}
          .config=${{...t,type:`custom:unraid-vm-card`}}
        ></unraid-vm-card>`}}render(){let e=this.getUnraidDevices(),t=this.resolveSelectedDevice(),n=this.config.title||t?.name_by_user||t?.name||`Unraid Server`;return L`
      <ha-card>
        <div class="header">
          <div class="header-main">
            <div class="header-icon">${K(tt,22)}</div>
            <div class="header-titles">
              <h2 class="header-title">${n} Dashboard</h2>
              <span class="header-subtitle">Unified Unraid Control Center</span>
            </div>
          </div>
          ${e.length>=2?L`
                  <div class="header-actions">
                    <label class="sr-only" for="server-switcher"
                      >Select Unraid server</label
                    >
                    <select
                      id="server-switcher"
                      class="server-switcher"
                      aria-label="Select Unraid server"
                      .value=${t?.id??``}
                      @change=${this.handleServerChange}
                    >
                      ${e.map(e=>L`
                          <option
                            value=${e.id}
                            ?selected=${e.id===t?.id}
                          >
                            ${e.name_by_user||e.name||e.id}
                          </option>
                        `)}
                    </select>
                  </div>
                `:z}
        </div>
        <div
          class="tab-strip ha-scrollbar"
          role="tablist"
          aria-label="Unraid sections"
          @keydown=${this.handleTabKeydown}
          @touchstart=${this.tabStripTouchListener}
          @touchmove=${this.tabStripTouchListener}
          @touchend=${this.tabStripTouchListener}
          @touchcancel=${this.tabStripTouchListener}
        >
          ${qn.map(e=>L` <button
                type="button"
                role="tab"
                id="tab-${e.id}"
                class="tab-btn ${this._activeTab===e.id?`active`:``}"
                aria-selected=${this._activeTab===e.id}
                aria-controls="panel-${e.id}"
                .tabIndex=${this._activeTab===e.id?0:-1}
                @click=${()=>this.selectTab(e.id)}
              >
                ${K(e.icon,20)} ${e.label}
              </button>`)}
        </div>
        ${qn.map(e=>L` <div
              role="tabpanel"
              id="panel-${e.id}"
              aria-labelledby="tab-${e.id}"
              tabindex="0"
              ?hidden=${this._activeTab!==e.id}
              @unraid-navigate-tab=${this.handleNavigateTab}
            >
              ${this._activeTab===e.id?this.renderActivePanel(t?.id):z}
            </div>`)}
      </ha-card>
    `}},editor:Lt,name:`Unraid Unified Dashboard Card`,description:`All-in-one Unraid master card with tabbed overview, storage, docker, UPS, and VM monitoring.`});