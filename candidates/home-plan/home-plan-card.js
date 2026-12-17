/* HA-BOARD Home Plan 0.18.0-rc.8 | Lit incorporated | see THIRD-PARTY-NOTICES.md
BSD 3-Clause License

Copyright (c) 2017 Google LLC. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

*/

// node_modules/@lit/reactive-element/css-tag.js
var t = globalThis;
var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
var s = Symbol();
var o = /* @__PURE__ */ new WeakMap();
var n = class {
  constructor(t6, e6, o9) {
    if (this._$cssResult$ = true, o9 !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t6, this.t = e6;
  }
  get styleSheet() {
    let t6 = this.o;
    const s6 = this.t;
    if (e && void 0 === t6) {
      const e6 = void 0 !== s6 && 1 === s6.length;
      e6 && (t6 = o.get(s6)), void 0 === t6 && ((this.o = t6 = new CSSStyleSheet()).replaceSync(this.cssText), e6 && o.set(s6, t6));
    }
    return t6;
  }
  toString() {
    return this.cssText;
  }
};
var r = (t6) => new n("string" == typeof t6 ? t6 : t6 + "", void 0, s);
var i = (t6, ...e6) => {
  const o9 = 1 === t6.length ? t6[0] : e6.reduce((e7, s6, o10) => e7 + ((t7) => {
    if (true === t7._$cssResult$) return t7.cssText;
    if ("number" == typeof t7) return t7;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + t7 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s6) + t6[o10 + 1], t6[0]);
  return new n(o9, t6, s);
};
var S = (s6, o9) => {
  if (e) s6.adoptedStyleSheets = o9.map((t6) => t6 instanceof CSSStyleSheet ? t6 : t6.styleSheet);
  else for (const e6 of o9) {
    const o10 = document.createElement("style"), n7 = t.litNonce;
    void 0 !== n7 && o10.setAttribute("nonce", n7), o10.textContent = e6.cssText, s6.appendChild(o10);
  }
};
var c = e ? (t6) => t6 : (t6) => t6 instanceof CSSStyleSheet ? ((t7) => {
  let e6 = "";
  for (const s6 of t7.cssRules) e6 += s6.cssText;
  return r(e6);
})(t6) : t6;

// node_modules/@lit/reactive-element/reactive-element.js
var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: h, getOwnPropertyNames: r2, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
var a = globalThis;
var c2 = a.trustedTypes;
var l = c2 ? c2.emptyScript : "";
var p = a.reactiveElementPolyfillSupport;
var d = (t6, s6) => t6;
var u = { toAttribute(t6, s6) {
  switch (s6) {
    case Boolean:
      t6 = t6 ? l : null;
      break;
    case Object:
    case Array:
      t6 = null == t6 ? t6 : JSON.stringify(t6);
  }
  return t6;
}, fromAttribute(t6, s6) {
  let i7 = t6;
  switch (s6) {
    case Boolean:
      i7 = null !== t6;
      break;
    case Number:
      i7 = null === t6 ? null : Number(t6);
      break;
    case Object:
    case Array:
      try {
        i7 = JSON.parse(t6);
      } catch (t7) {
        i7 = null;
      }
  }
  return i7;
} };
var f = (t6, s6) => !i2(t6, s6);
var b = { attribute: true, type: String, converter: u, reflect: false, useDefault: false, hasChanged: f };
Symbol.metadata ??= Symbol("metadata"), a.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var y = class extends HTMLElement {
  static addInitializer(t6) {
    this._$Ei(), (this.l ??= []).push(t6);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t6, s6 = b) {
    if (s6.state && (s6.attribute = false), this._$Ei(), this.prototype.hasOwnProperty(t6) && ((s6 = Object.create(s6)).wrapped = true), this.elementProperties.set(t6, s6), !s6.noAccessor) {
      const i7 = Symbol(), h5 = this.getPropertyDescriptor(t6, i7, s6);
      void 0 !== h5 && e2(this.prototype, t6, h5);
    }
  }
  static getPropertyDescriptor(t6, s6, i7) {
    const { get: e6, set: r6 } = h(this.prototype, t6) ?? { get() {
      return this[s6];
    }, set(t7) {
      this[s6] = t7;
    } };
    return { get: e6, set(s7) {
      const h5 = e6?.call(this);
      r6?.call(this, s7), this.requestUpdate(t6, h5, i7);
    }, configurable: true, enumerable: true };
  }
  static getPropertyOptions(t6) {
    return this.elementProperties.get(t6) ?? b;
  }
  static _$Ei() {
    if (this.hasOwnProperty(d("elementProperties"))) return;
    const t6 = n2(this);
    t6.finalize(), void 0 !== t6.l && (this.l = [...t6.l]), this.elementProperties = new Map(t6.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(d("finalized"))) return;
    if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
      const t7 = this.properties, s6 = [...r2(t7), ...o2(t7)];
      for (const i7 of s6) this.createProperty(i7, t7[i7]);
    }
    const t6 = this[Symbol.metadata];
    if (null !== t6) {
      const s6 = litPropertyMetadata.get(t6);
      if (void 0 !== s6) for (const [t7, i7] of s6) this.elementProperties.set(t7, i7);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t7, s6] of this.elementProperties) {
      const i7 = this._$Eu(t7, s6);
      void 0 !== i7 && this._$Eh.set(i7, t7);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(s6) {
    const i7 = [];
    if (Array.isArray(s6)) {
      const e6 = new Set(s6.flat(1 / 0).reverse());
      for (const s7 of e6) i7.unshift(c(s7));
    } else void 0 !== s6 && i7.push(c(s6));
    return i7;
  }
  static _$Eu(t6, s6) {
    const i7 = s6.attribute;
    return false === i7 ? void 0 : "string" == typeof i7 ? i7 : "string" == typeof t6 ? t6.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t6) => this.enableUpdating = t6), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t6) => t6(this));
  }
  addController(t6) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t6), void 0 !== this.renderRoot && this.isConnected && t6.hostConnected?.();
  }
  removeController(t6) {
    this._$EO?.delete(t6);
  }
  _$E_() {
    const t6 = /* @__PURE__ */ new Map(), s6 = this.constructor.elementProperties;
    for (const i7 of s6.keys()) this.hasOwnProperty(i7) && (t6.set(i7, this[i7]), delete this[i7]);
    t6.size > 0 && (this._$Ep = t6);
  }
  createRenderRoot() {
    const t6 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return S(t6, this.constructor.elementStyles), t6;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(true), this._$EO?.forEach((t6) => t6.hostConnected?.());
  }
  enableUpdating(t6) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t6) => t6.hostDisconnected?.());
  }
  attributeChangedCallback(t6, s6, i7) {
    this._$AK(t6, i7);
  }
  _$ET(t6, s6) {
    const i7 = this.constructor.elementProperties.get(t6), e6 = this.constructor._$Eu(t6, i7);
    if (void 0 !== e6 && true === i7.reflect) {
      const h5 = (void 0 !== i7.converter?.toAttribute ? i7.converter : u).toAttribute(s6, i7.type);
      this._$Em = t6, null == h5 ? this.removeAttribute(e6) : this.setAttribute(e6, h5), this._$Em = null;
    }
  }
  _$AK(t6, s6) {
    const i7 = this.constructor, e6 = i7._$Eh.get(t6);
    if (void 0 !== e6 && this._$Em !== e6) {
      const t7 = i7.getPropertyOptions(e6), h5 = "function" == typeof t7.converter ? { fromAttribute: t7.converter } : void 0 !== t7.converter?.fromAttribute ? t7.converter : u;
      this._$Em = e6;
      const r6 = h5.fromAttribute(s6, t7.type);
      this[e6] = r6 ?? this._$Ej?.get(e6) ?? r6, this._$Em = null;
    }
  }
  requestUpdate(t6, s6, i7, e6 = false, h5) {
    if (void 0 !== t6) {
      const r6 = this.constructor;
      if (false === e6 && (h5 = this[t6]), i7 ??= r6.getPropertyOptions(t6), !((i7.hasChanged ?? f)(h5, s6) || i7.useDefault && i7.reflect && h5 === this._$Ej?.get(t6) && !this.hasAttribute(r6._$Eu(t6, i7)))) return;
      this.C(t6, s6, i7);
    }
    false === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(t6, s6, { useDefault: i7, reflect: e6, wrapped: h5 }, r6) {
    i7 && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t6) && (this._$Ej.set(t6, r6 ?? s6 ?? this[t6]), true !== h5 || void 0 !== r6) || (this._$AL.has(t6) || (this.hasUpdated || i7 || (s6 = void 0), this._$AL.set(t6, s6)), true === e6 && this._$Em !== t6 && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t6));
  }
  async _$EP() {
    this.isUpdatePending = true;
    try {
      await this._$ES;
    } catch (t7) {
      Promise.reject(t7);
    }
    const t6 = this.scheduleUpdate();
    return null != t6 && await t6, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [t8, s7] of this._$Ep) this[t8] = s7;
        this._$Ep = void 0;
      }
      const t7 = this.constructor.elementProperties;
      if (t7.size > 0) for (const [s7, i7] of t7) {
        const { wrapped: t8 } = i7, e6 = this[s7];
        true !== t8 || this._$AL.has(s7) || void 0 === e6 || this.C(s7, void 0, i7, e6);
      }
    }
    let t6 = false;
    const s6 = this._$AL;
    try {
      t6 = this.shouldUpdate(s6), t6 ? (this.willUpdate(s6), this._$EO?.forEach((t7) => t7.hostUpdate?.()), this.update(s6)) : this._$EM();
    } catch (s7) {
      throw t6 = false, this._$EM(), s7;
    }
    t6 && this._$AE(s6);
  }
  willUpdate(t6) {
  }
  _$AE(t6) {
    this._$EO?.forEach((t7) => t7.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t6)), this.updated(t6);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = false;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(t6) {
    return true;
  }
  update(t6) {
    this._$Eq &&= this._$Eq.forEach((t7) => this._$ET(t7, this[t7])), this._$EM();
  }
  updated(t6) {
  }
  firstUpdated(t6) {
  }
};
y.elementStyles = [], y.shadowRootOptions = { mode: "open" }, y[d("elementProperties")] = /* @__PURE__ */ new Map(), y[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: y }), (a.reactiveElementVersions ??= []).push("2.1.2");

// node_modules/lit-html/lit-html.js
var t2 = globalThis;
var i3 = (t6) => t6;
var s2 = t2.trustedTypes;
var e3 = s2 ? s2.createPolicy("lit-html", { createHTML: (t6) => t6 }) : void 0;
var h2 = "$lit$";
var o3 = `lit$${Math.random().toFixed(9).slice(2)}$`;
var n3 = "?" + o3;
var r3 = `<${n3}>`;
var l2 = document;
var c3 = () => l2.createComment("");
var a2 = (t6) => null === t6 || "object" != typeof t6 && "function" != typeof t6;
var u2 = Array.isArray;
var d2 = (t6) => u2(t6) || "function" == typeof t6?.[Symbol.iterator];
var f2 = "[ 	\n\f\r]";
var v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
var _ = /-->/g;
var m = />/g;
var p2 = RegExp(`>|${f2}(?:([^\\s"'>=/]+)(${f2}*=${f2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
var g = /'/g;
var $ = /"/g;
var y2 = /^(?:script|style|textarea|title)$/i;
var x = (t6) => (i7, ...s6) => ({ _$litType$: t6, strings: i7, values: s6 });
var b2 = x(1);
var w = x(2);
var T = x(3);
var E = Symbol.for("lit-noChange");
var A = Symbol.for("lit-nothing");
var C = /* @__PURE__ */ new WeakMap();
var P = l2.createTreeWalker(l2, 129);
function V(t6, i7) {
  if (!u2(t6) || !t6.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return void 0 !== e3 ? e3.createHTML(i7) : i7;
}
var N = (t6, i7) => {
  const s6 = t6.length - 1, e6 = [];
  let n7, l4 = 2 === i7 ? "<svg>" : 3 === i7 ? "<math>" : "", c6 = v;
  for (let i8 = 0; i8 < s6; i8++) {
    const s7 = t6[i8];
    let a3, u5, d3 = -1, f4 = 0;
    for (; f4 < s7.length && (c6.lastIndex = f4, u5 = c6.exec(s7), null !== u5); ) f4 = c6.lastIndex, c6 === v ? "!--" === u5[1] ? c6 = _ : void 0 !== u5[1] ? c6 = m : void 0 !== u5[2] ? (y2.test(u5[2]) && (n7 = RegExp("</" + u5[2], "g")), c6 = p2) : void 0 !== u5[3] && (c6 = p2) : c6 === p2 ? ">" === u5[0] ? (c6 = n7 ?? v, d3 = -1) : void 0 === u5[1] ? d3 = -2 : (d3 = c6.lastIndex - u5[2].length, a3 = u5[1], c6 = void 0 === u5[3] ? p2 : '"' === u5[3] ? $ : g) : c6 === $ || c6 === g ? c6 = p2 : c6 === _ || c6 === m ? c6 = v : (c6 = p2, n7 = void 0);
    const x2 = c6 === p2 && t6[i8 + 1].startsWith("/>") ? " " : "";
    l4 += c6 === v ? s7 + r3 : d3 >= 0 ? (e6.push(a3), s7.slice(0, d3) + h2 + s7.slice(d3) + o3 + x2) : s7 + o3 + (-2 === d3 ? i8 : x2);
  }
  return [V(t6, l4 + (t6[s6] || "<?>") + (2 === i7 ? "</svg>" : 3 === i7 ? "</math>" : "")), e6];
};
var S2 = class _S {
  constructor({ strings: t6, _$litType$: i7 }, e6) {
    let r6;
    this.parts = [];
    let l4 = 0, a3 = 0;
    const u5 = t6.length - 1, d3 = this.parts, [f4, v3] = N(t6, i7);
    if (this.el = _S.createElement(f4, e6), P.currentNode = this.el.content, 2 === i7 || 3 === i7) {
      const t7 = this.el.content.firstChild;
      t7.replaceWith(...t7.childNodes);
    }
    for (; null !== (r6 = P.nextNode()) && d3.length < u5; ) {
      if (1 === r6.nodeType) {
        if (r6.hasAttributes()) for (const t7 of r6.getAttributeNames()) if (t7.endsWith(h2)) {
          const i8 = v3[a3++], s6 = r6.getAttribute(t7).split(o3), e7 = /([.?@])?(.*)/.exec(i8);
          d3.push({ type: 1, index: l4, name: e7[2], strings: s6, ctor: "." === e7[1] ? I : "?" === e7[1] ? L : "@" === e7[1] ? z : H }), r6.removeAttribute(t7);
        } else t7.startsWith(o3) && (d3.push({ type: 6, index: l4 }), r6.removeAttribute(t7));
        if (y2.test(r6.tagName)) {
          const t7 = r6.textContent.split(o3), i8 = t7.length - 1;
          if (i8 > 0) {
            r6.textContent = s2 ? s2.emptyScript : "";
            for (let s6 = 0; s6 < i8; s6++) r6.append(t7[s6], c3()), P.nextNode(), d3.push({ type: 2, index: ++l4 });
            r6.append(t7[i8], c3());
          }
        }
      } else if (8 === r6.nodeType) if (r6.data === n3) d3.push({ type: 2, index: l4 });
      else {
        let t7 = -1;
        for (; -1 !== (t7 = r6.data.indexOf(o3, t7 + 1)); ) d3.push({ type: 7, index: l4 }), t7 += o3.length - 1;
      }
      l4++;
    }
  }
  static createElement(t6, i7) {
    const s6 = l2.createElement("template");
    return s6.innerHTML = t6, s6;
  }
};
function M(t6, i7, s6 = t6, e6) {
  if (i7 === E) return i7;
  let h5 = void 0 !== e6 ? s6._$Co?.[e6] : s6._$Cl;
  const o9 = a2(i7) ? void 0 : i7._$litDirective$;
  return h5?.constructor !== o9 && (h5?._$AO?.(false), void 0 === o9 ? h5 = void 0 : (h5 = new o9(t6), h5._$AT(t6, s6, e6)), void 0 !== e6 ? (s6._$Co ??= [])[e6] = h5 : s6._$Cl = h5), void 0 !== h5 && (i7 = M(t6, h5._$AS(t6, i7.values), h5, e6)), i7;
}
var R = class {
  constructor(t6, i7) {
    this._$AV = [], this._$AN = void 0, this._$AD = t6, this._$AM = i7;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t6) {
    const { el: { content: i7 }, parts: s6 } = this._$AD, e6 = (t6?.creationScope ?? l2).importNode(i7, true);
    P.currentNode = e6;
    let h5 = P.nextNode(), o9 = 0, n7 = 0, r6 = s6[0];
    for (; void 0 !== r6; ) {
      if (o9 === r6.index) {
        let i8;
        2 === r6.type ? i8 = new k(h5, h5.nextSibling, this, t6) : 1 === r6.type ? i8 = new r6.ctor(h5, r6.name, r6.strings, this, t6) : 6 === r6.type && (i8 = new Z(h5, this, t6)), this._$AV.push(i8), r6 = s6[++n7];
      }
      o9 !== r6?.index && (h5 = P.nextNode(), o9++);
    }
    return P.currentNode = l2, e6;
  }
  p(t6) {
    let i7 = 0;
    for (const s6 of this._$AV) void 0 !== s6 && (void 0 !== s6.strings ? (s6._$AI(t6, s6, i7), i7 += s6.strings.length - 2) : s6._$AI(t6[i7])), i7++;
  }
};
var k = class _k {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t6, i7, s6, e6) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t6, this._$AB = i7, this._$AM = s6, this.options = e6, this._$Cv = e6?.isConnected ?? true;
  }
  get parentNode() {
    let t6 = this._$AA.parentNode;
    const i7 = this._$AM;
    return void 0 !== i7 && 11 === t6?.nodeType && (t6 = i7.parentNode), t6;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t6, i7 = this) {
    t6 = M(this, t6, i7), a2(t6) ? t6 === A || null == t6 || "" === t6 ? (this._$AH !== A && this._$AR(), this._$AH = A) : t6 !== this._$AH && t6 !== E && this._(t6) : void 0 !== t6._$litType$ ? this.$(t6) : void 0 !== t6.nodeType ? this.T(t6) : d2(t6) ? this.k(t6) : this._(t6);
  }
  O(t6) {
    return this._$AA.parentNode.insertBefore(t6, this._$AB);
  }
  T(t6) {
    this._$AH !== t6 && (this._$AR(), this._$AH = this.O(t6));
  }
  _(t6) {
    this._$AH !== A && a2(this._$AH) ? this._$AA.nextSibling.data = t6 : this.T(l2.createTextNode(t6)), this._$AH = t6;
  }
  $(t6) {
    const { values: i7, _$litType$: s6 } = t6, e6 = "number" == typeof s6 ? this._$AC(t6) : (void 0 === s6.el && (s6.el = S2.createElement(V(s6.h, s6.h[0]), this.options)), s6);
    if (this._$AH?._$AD === e6) this._$AH.p(i7);
    else {
      const t7 = new R(e6, this), s7 = t7.u(this.options);
      t7.p(i7), this.T(s7), this._$AH = t7;
    }
  }
  _$AC(t6) {
    let i7 = C.get(t6.strings);
    return void 0 === i7 && C.set(t6.strings, i7 = new S2(t6)), i7;
  }
  k(t6) {
    u2(this._$AH) || (this._$AH = [], this._$AR());
    const i7 = this._$AH;
    let s6, e6 = 0;
    for (const h5 of t6) e6 === i7.length ? i7.push(s6 = new _k(this.O(c3()), this.O(c3()), this, this.options)) : s6 = i7[e6], s6._$AI(h5), e6++;
    e6 < i7.length && (this._$AR(s6 && s6._$AB.nextSibling, e6), i7.length = e6);
  }
  _$AR(t6 = this._$AA.nextSibling, s6) {
    for (this._$AP?.(false, true, s6); t6 !== this._$AB; ) {
      const s7 = i3(t6).nextSibling;
      i3(t6).remove(), t6 = s7;
    }
  }
  setConnected(t6) {
    void 0 === this._$AM && (this._$Cv = t6, this._$AP?.(t6));
  }
};
var H = class {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t6, i7, s6, e6, h5) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t6, this.name = i7, this._$AM = e6, this.options = h5, s6.length > 2 || "" !== s6[0] || "" !== s6[1] ? (this._$AH = Array(s6.length - 1).fill(new String()), this.strings = s6) : this._$AH = A;
  }
  _$AI(t6, i7 = this, s6, e6) {
    const h5 = this.strings;
    let o9 = false;
    if (void 0 === h5) t6 = M(this, t6, i7, 0), o9 = !a2(t6) || t6 !== this._$AH && t6 !== E, o9 && (this._$AH = t6);
    else {
      const e7 = t6;
      let n7, r6;
      for (t6 = h5[0], n7 = 0; n7 < h5.length - 1; n7++) r6 = M(this, e7[s6 + n7], i7, n7), r6 === E && (r6 = this._$AH[n7]), o9 ||= !a2(r6) || r6 !== this._$AH[n7], r6 === A ? t6 = A : t6 !== A && (t6 += (r6 ?? "") + h5[n7 + 1]), this._$AH[n7] = r6;
    }
    o9 && !e6 && this.j(t6);
  }
  j(t6) {
    t6 === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t6 ?? "");
  }
};
var I = class extends H {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t6) {
    this.element[this.name] = t6 === A ? void 0 : t6;
  }
};
var L = class extends H {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t6) {
    this.element.toggleAttribute(this.name, !!t6 && t6 !== A);
  }
};
var z = class extends H {
  constructor(t6, i7, s6, e6, h5) {
    super(t6, i7, s6, e6, h5), this.type = 5;
  }
  _$AI(t6, i7 = this) {
    if ((t6 = M(this, t6, i7, 0) ?? A) === E) return;
    const s6 = this._$AH, e6 = t6 === A && s6 !== A || t6.capture !== s6.capture || t6.once !== s6.once || t6.passive !== s6.passive, h5 = t6 !== A && (s6 === A || e6);
    e6 && this.element.removeEventListener(this.name, this, s6), h5 && this.element.addEventListener(this.name, this, t6), this._$AH = t6;
  }
  handleEvent(t6) {
    "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t6) : this._$AH.handleEvent(t6);
  }
};
var Z = class {
  constructor(t6, i7, s6) {
    this.element = t6, this.type = 6, this._$AN = void 0, this._$AM = i7, this.options = s6;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t6) {
    M(this, t6);
  }
};
var j = { M: h2, P: o3, A: n3, C: 1, L: N, R, D: d2, V: M, I: k, H, N: L, U: z, B: I, F: Z };
var B = t2.litHtmlPolyfillSupport;
B?.(S2, k), (t2.litHtmlVersions ??= []).push("3.3.3");
var D = (t6, i7, s6) => {
  const e6 = s6?.renderBefore ?? i7;
  let h5 = e6._$litPart$;
  if (void 0 === h5) {
    const t7 = s6?.renderBefore ?? null;
    e6._$litPart$ = h5 = new k(i7.insertBefore(c3(), t7), t7, void 0, s6 ?? {});
  }
  return h5._$AI(t6), h5;
};

// node_modules/lit-element/lit-element.js
var s3 = globalThis;
var i4 = class extends y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t6 = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t6.firstChild, t6;
  }
  update(t6) {
    const r6 = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t6), this._$Do = D(r6, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(true);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(false);
  }
  render() {
    return E;
  }
};
i4._$litElement$ = true, i4["finalized"] = true, s3.litElementHydrateSupport?.({ LitElement: i4 });
var o4 = s3.litElementPolyfillSupport;
o4?.({ LitElement: i4 });
(s3.litElementVersions ??= []).push("4.2.0");

// node_modules/lit-html/directive.js
var t3 = { ATTRIBUTE: 1, CHILD: 2, PROPERTY: 3, BOOLEAN_ATTRIBUTE: 4, EVENT: 5, ELEMENT: 6 };
var e4 = (t6) => (...e6) => ({ _$litDirective$: t6, values: e6 });
var i5 = class {
  constructor(t6) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(t6, e6, i7) {
    this._$Ct = t6, this._$AM = e6, this._$Ci = i7;
  }
  _$AS(t6, e6) {
    return this.update(t6, e6);
  }
  update(t6, e6) {
    return this.render(...e6);
  }
};

// node_modules/lit-html/directive-helpers.js
var { I: t4 } = j;
var i6 = (o9) => o9;
var r4 = (o9) => void 0 === o9.strings;
var s4 = () => document.createComment("");
var v2 = (o9, n7, e6) => {
  const l4 = o9._$AA.parentNode, d3 = void 0 === n7 ? o9._$AB : n7._$AA;
  if (void 0 === e6) {
    const i7 = l4.insertBefore(s4(), d3), n8 = l4.insertBefore(s4(), d3);
    e6 = new t4(i7, n8, o9, o9.options);
  } else {
    const t6 = e6._$AB.nextSibling, n8 = e6._$AM, c6 = n8 !== o9;
    if (c6) {
      let t7;
      e6._$AQ?.(o9), e6._$AM = o9, void 0 !== e6._$AP && (t7 = o9._$AU) !== n8._$AU && e6._$AP(t7);
    }
    if (t6 !== d3 || c6) {
      let o10 = e6._$AA;
      for (; o10 !== t6; ) {
        const t7 = i6(o10).nextSibling;
        i6(l4).insertBefore(o10, d3), o10 = t7;
      }
    }
  }
  return e6;
};
var u3 = (o9, t6, i7 = o9) => (o9._$AI(t6, i7), o9);
var m2 = {};
var p3 = (o9, t6 = m2) => o9._$AH = t6;
var M2 = (o9) => o9._$AH;
var h3 = (o9) => {
  o9._$AR(), o9._$AA.remove();
};

// node_modules/lit-html/directives/repeat.js
var u4 = (e6, s6, t6) => {
  const r6 = /* @__PURE__ */ new Map();
  for (let l4 = s6; l4 <= t6; l4++) r6.set(e6[l4], l4);
  return r6;
};
var c4 = e4(class extends i5 {
  constructor(e6) {
    if (super(e6), e6.type !== t3.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(e6, s6, t6) {
    let r6;
    void 0 === t6 ? t6 = s6 : void 0 !== s6 && (r6 = s6);
    const l4 = [], o9 = [];
    let i7 = 0;
    for (const s7 of e6) l4[i7] = r6 ? r6(s7, i7) : i7, o9[i7] = t6(s7, i7), i7++;
    return { values: o9, keys: l4 };
  }
  render(e6, s6, t6) {
    return this.dt(e6, s6, t6).values;
  }
  update(s6, [t6, r6, c6]) {
    const d3 = M2(s6), { values: p4, keys: a3 } = this.dt(t6, r6, c6);
    if (!Array.isArray(d3)) return this.ut = a3, p4;
    const h5 = this.ut ??= [], v3 = [];
    let m3, y3, x2 = 0, j2 = d3.length - 1, k2 = 0, w2 = p4.length - 1;
    for (; x2 <= j2 && k2 <= w2; ) if (null === d3[x2]) x2++;
    else if (null === d3[j2]) j2--;
    else if (h5[x2] === a3[k2]) v3[k2] = u3(d3[x2], p4[k2]), x2++, k2++;
    else if (h5[j2] === a3[w2]) v3[w2] = u3(d3[j2], p4[w2]), j2--, w2--;
    else if (h5[x2] === a3[w2]) v3[w2] = u3(d3[x2], p4[w2]), v2(s6, v3[w2 + 1], d3[x2]), x2++, w2--;
    else if (h5[j2] === a3[k2]) v3[k2] = u3(d3[j2], p4[k2]), v2(s6, d3[x2], d3[j2]), j2--, k2++;
    else if (void 0 === m3 && (m3 = u4(a3, k2, w2), y3 = u4(h5, x2, j2)), m3.has(h5[x2])) if (m3.has(h5[j2])) {
      const e6 = y3.get(a3[k2]), t7 = void 0 !== e6 ? d3[e6] : null;
      if (null === t7) {
        const e7 = v2(s6, d3[x2]);
        u3(e7, p4[k2]), v3[k2] = e7;
      } else v3[k2] = u3(t7, p4[k2]), v2(s6, d3[x2], t7), d3[e6] = null;
      k2++;
    } else h3(d3[j2]), j2--;
    else h3(d3[x2]), x2++;
    for (; k2 <= w2; ) {
      const e6 = v2(s6, v3[w2 + 1]);
      u3(e6, p4[k2]), v3[k2++] = e6;
    }
    for (; x2 <= j2; ) {
      const e6 = d3[x2++];
      null !== e6 && h3(e6);
    }
    return this.ut = a3, p3(s6, v3), E;
  }
});

// node_modules/lit-html/directives/unsafe-html.js
var e5 = class extends i5 {
  constructor(i7) {
    if (super(i7), this.it = A, i7.type !== t3.CHILD) throw Error(this.constructor.directiveName + "() can only be used in child bindings");
  }
  render(r6) {
    if (r6 === A || null == r6) return this._t = void 0, this.it = r6;
    if (r6 === E) return r6;
    if ("string" != typeof r6) throw Error(this.constructor.directiveName + "() called with a non-string value");
    if (r6 === this.it) return this._t;
    this.it = r6;
    const s6 = [r6];
    return s6.raw = s6, this._t = { _$litType$: this.constructor.resultType, strings: s6, values: [] };
  }
};
e5.directiveName = "unsafeHTML", e5.resultType = 1;
var o5 = e4(e5);

// node_modules/lit-html/directives/unsafe-svg.js
var t5 = class extends e5 {
};
t5.directiveName = "unsafeSVG", t5.resultType = 2;
var o6 = e4(t5);

// src/candidate/home-plan-preference-drawer.css
var home_plan_preference_drawer_default = `/* The modal lives in the card's shadow tree. No overlay or document-level styles. */
dialog.hp-pref {
  --accent:#dfd1ff; --line:#ffffff1a; --muted:#cbc5d6; --gold:#ffda8b;
  --pad:clamp(14px,4vw,24px);
  color-scheme:dark; color:#fcf9ff; background:linear-gradient(160deg,#35313f,#24222d 70%);
  font:500 14px/1.4 Inter,system-ui,"Segoe UI",sans-serif; letter-spacing:-.01em;
  position:fixed; inset:0 0 0 auto; margin:0; border:0; border-left:1px solid var(--line);
  border-radius:0; padding:0; box-sizing:border-box; width:min(466px,100vw);
  max-width:100vw; height:100vh; height:100dvh; max-height:100vh; max-height:100dvh;
  box-shadow:-25px 0 70px #08071050; overflow:hidden; overscroll-behavior:contain;
}
.hp-pref[open] {display:flex;flex-direction:column}
.hp-pref::backdrop {background:#0d0a1285;backdrop-filter:blur(2px)}
.hp-pref * {box-sizing:border-box;min-width:0}
.hp-pref :is(h2,h3,p) {margin:0;overflow-wrap:anywhere}
.hp-pref h2 {display:flex;align-items:center;gap:8px;flex:1;font-size:21px;letter-spacing:-.04em}
.hp-pref h2 ha-icon {color:var(--accent);--mdc-icon-size:22px;width:22px;height:22px}
.hp-pref h3 {font-size:16px;letter-spacing:-.025em}
.hp-pref p {font-size:13px;color:var(--muted);line-height:1.5;margin-top:8px}
.hp-pref :is(button,select,textarea) {font:inherit;letter-spacing:inherit;color:inherit}
.hp-pref button {
  display:inline-flex;justify-content:center;align-items:center;gap:7px;line-height:1.3;
  min-height:44px;background:#ffffff06;border:1px solid #ffffff21;border-radius:24px;
  padding:0 14px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;
}
.hp-pref button:disabled {opacity:.46;cursor:default}
.hp-pref button:hover:enabled {background-color:#ffffff12}
.hp-pref :is(button,select,textarea):focus-visible {outline:3px solid var(--accent);outline-offset:1px}
.hp-pref svg {width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hp-pref :is(.pref-head,.pref-foot) {padding:14px var(--pad);flex:none}
.hp-pref .pref-head {border-bottom:1px solid var(--line);padding-top:max(14px,env(safe-area-inset-top))}
.hp-pref .pref-foot {border-top:1px solid var(--line);padding-bottom:max(14px,env(safe-area-inset-bottom))}
.hp-pref :is(.pref-top,.pref-line,.pref-buttons,.pref-pickers,li,nav) {display:flex;align-items:center;gap:9px}
.hp-pref .pref-line {justify-content:space-between;font-size:13px;color:var(--muted)}
.hp-pref .pref-line strong {color:var(--accent)}
.hp-pref .pref-line h3 {color:#fcf9ff}
.hp-pref [data-pref-close] {width:44px;padding:0;flex:none;background:#ffffff0b}
.hp-pref [data-pref-yaml] {font-size:13px;color:var(--accent)}
.hp-pref nav {gap:4px;padding:4px;border-radius:28px;background:#17151e77;border:1px solid #ffffff12;margin-top:12px}
.hp-pref nav button {flex:1;min-height:40px;padding:0 6px;border:0;color:var(--muted);background:none;gap:5px}
.hp-pref nav button[aria-pressed=true] {background:#564e62;color:#fff;box-shadow:inset 0 0 0 1px #ffffff12}
.hp-pref nav ha-icon {--mdc-icon-size:17px;width:17px;height:17px}
.hp-pref .pref-buttons button {flex:1}
.hp-pref button[data-pref-save]:enabled {flex:1.3;background:var(--accent);color:#322540;font-weight:650}
.hp-pref button[data-pref-save]:hover {filter:brightness(1.05)}
.hp-pref .pref-foot p {text-align:center}
.hp-pref .pref-body {flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px var(--pad) 24px;scrollbar-width:thin;scrollbar-color:#746b81 transparent}
.hp-pref .pref-pickers {margin-bottom:14px}
.hp-pref select {width:100%;flex:1;border-radius:13px;padding:0 10px;min-height:44px;background:#211e2a99;border:1px solid #ffffff21;text-overflow:ellipsis;cursor:pointer}
.hp-pref option {color:white;background:#302e39}
.hp-pref section+section {margin-top:16px;padding-top:16px;border-top:1px solid var(--line)}
.hp-pref .pref-source {font-size:13px;color:var(--accent)}
.hp-pref [data-pref-clear] {font-size:13px;color:var(--accent);border:0;background:transparent;padding:0 6px;text-decoration:underline;text-underline-offset:3px}
.hp-pref [data-pref-clear]:disabled {visibility:hidden}
.hp-pref .pref-choices {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.hp-pref .pref-choices button {border-radius:14px;min-height:74px;padding:10px 12px;align-items:stretch;flex-direction:column;gap:9px}
.hp-pref .pref-choices button[aria-pressed=true] {border-color:#c3acef;background:#bd9cff16;color:#ebdfff}
.hp-pref .pref-choices button>span:last-child {display:flex;align-items:center;justify-content:space-between;text-align:left;overflow-wrap:anywhere}
.hp-pref .pref-choices ha-icon {color:var(--accent);margin-left:3px}
.hp-pref button[data-pref-compact] {border:0;padding:0;background:none;flex:none;width:46px}
.hp-pref [data-pref-compact] span {display:block;width:40px;height:24px;border-radius:18px;background:#66616f;padding:3px}
.hp-pref [data-pref-compact] span:after {content:"";display:block;width:18px;height:18px;border-radius:50%;background:#fff}
.hp-pref [data-pref-compact][aria-checked=true] span {background:var(--accent)}
.hp-pref [data-pref-compact][aria-checked=true] span:after {background:#392a49;transform:translateX(16px)}
.hp-pref ol {list-style:none;padding:2px 8px 2px 12px;margin:12px 0 0;border-radius:14px;border:1px solid var(--line);background:#1f1b2659}
.hp-pref li {padding:4px 0;gap:6px}
.hp-pref li+li {border-top:1px solid var(--line)}
.hp-pref li span {color:var(--muted);font-size:13px;width:14px}
.hp-pref li b {font-weight:550;flex:1;overflow-wrap:anywhere}
.hp-pref li button {border:0;width:44px;flex:none;padding:0;background:#ffffff08}
.hp-pref textarea {
  width:100%;resize:vertical;min-height:120px;padding:12px;white-space:pre-wrap;
  overflow-wrap:anywhere;font:13px/1.5 ui-monospace,monospace;color:#eedcb5;user-select:text;
  border:1px solid var(--line);border-radius:13px;background:#17151f;margin:16px 0 10px;
}
.hp-pref [data-pref-reset],.hp-pref [data-pref-copy] {color:var(--accent)}

/* Miniatures use a shared scale. Only the detailed style reserves a second row. */
.hp-pref .pref-art {
  position:relative;display:block;isolation:isolate;overflow:hidden;height:24px;
  --inset:5px;--rail:5px;--weight:3px;border-radius:6px;background:#ffffff0b;
}
.hp-pref .pref-sky {
  position:absolute;inset:0;z-index:-1;background:
    radial-gradient(#ecebff88 1px,transparent 1.2px) 2px 4px/39px 27px,
    linear-gradient(90deg,#42456e,#5a5686 24%,#b98158 32%,#bd9057 52%,#966344 71%,#554b7c 79%,#42456e);
}
.hp-pref .pref-sky svg {
  position:absolute;left:var(--inset);top:1px;width:calc(100% - 2 * var(--inset));
  height:calc(100% - var(--rail));stroke:#ffedcbaa;stroke-width:1.4;
}
.hp-pref .pref-rail {
  position:absolute;bottom:var(--rail);left:var(--inset);right:var(--inset);
  height:var(--weight);border-radius:20px;background:#1a172775;
}
.hp-pref .pref-rail i {
  position:absolute;height:100%;left:35%;right:12.5%;border-radius:20px;
  background:var(--gold);box-shadow:0 0 9px #ffbc5661;
}
.hp-pref .pref-rail:after {
  content:"";position:absolute;bottom:-2px;left:76%;width:2px;
  height:16px;border-radius:4px;background:white;box-shadow:0 0 5px #ffffff5e;
}
.hp-pref .pref-art:is([data-style="arriere-plan"],[data-style="desactive"]):not([data-large]):after {
  content:"";position:absolute;left:7%;top:31%;height:4px;width:42%;border-radius:5px;background:#ffffff88;
}
.hp-pref .pref-art[data-style="desactive"]:not([data-large]):after {top:43%}
.hp-pref .pref-art[data-style="micro-barre"] .pref-rail {background:linear-gradient(90deg,#8586bb,#8284b0 27%,#c89664 32%,#c89664 69%,#8586bb 75%)}
.hp-pref .pref-art[data-style="micro-barre"] .pref-rail:after {height:11px;bottom:-4px}
.hp-pref .pref-art[data-style="micro-barre"]:not([data-large]) {--rail:10px}
.hp-pref .pref-art[data-large] {
  display:flex;align-items:center;--inset:16px;--rail:11px;height:96px;
  margin:8px 0 6px;border:1px solid #e6bc7954;border-radius:20px;background:linear-gradient(115deg,#493e32,#39322f);
}
.hp-pref .pref-art[data-large][data-style="detaille"] {height:147px;align-items:flex-start;padding-top:11px;--rail:28px;--weight:5px}
.hp-pref .pref-art[data-large][data-style="detaille"] .pref-sky {top:55px;mask-image:linear-gradient(transparent,#000 20%,#000 73%,transparent)}
.hp-pref .pref-art[data-large][data-style="detaille"] .pref-rail:after {height:51px}
.hp-pref .pref-art[data-large][data-style="arriere-plan"] .pref-sky {
  opacity:.64;mask-image:linear-gradient(to top,#000,#0008 58%,#000);
}
.hp-pref .pref-sky ha-icon {position:absolute;left:16%;top:12%;color:#e7e4ff;--mdc-icon-size:15px;transform:translateX(-50%)}
.hp-pref .pref-sky ha-icon:nth-of-type(2) {left:52%;color:#ffe3a2}
.hp-pref .pref-sky ha-icon:nth-of-type(3) {left:85%}
.hp-pref .pref-art[data-large]:not([data-style="micro-barre"]) .pref-rail i:after {
  content:"";position:absolute;right:0;top:50%;transform:translate(50%,-50%);width:6px;height:6px;
  border:2px solid var(--gold);background:#302e39;border-radius:50%;
}
.hp-pref .pref-example {display:grid;grid-template-columns:auto 1fr;gap:2px 10px;align-items:center;padding:0 var(--inset);text-shadow:0 1px 5px #170e1b}
.hp-pref .pref-example ha-icon {grid-row:span 2;display:grid;place-items:center;--mdc-icon-size:22px;width:38px;height:38px;background:#ffdc94;color:#533511;border-radius:50%}
.hp-pref .pref-example b {font-size:15px}
.hp-pref .pref-example span {color:#ffe2ae;font-size:13px}
.hp-pref .pref-ticks {position:absolute;inset:auto var(--inset) 7px;display:flex;justify-content:space-between;color:#efebf5;font-size:12px}

@media(max-width:410px) {
  .hp-pref h2 {font-size:19px}
  .hp-pref :is(nav button,.pref-choices button,[data-pref-yaml]) {font-size:13px;padding-inline:7px}
  .hp-pref select {font-size:16px}
  .hp-pref .pref-buttons button {padding:0 7px}
}
@media(max-width:365px) {
  .hp-pref :is(h2,nav) ha-icon {display:none}
  .hp-pref .pref-pickers {flex-direction:column}
  .hp-pref .pref-pickers select {flex:none}
}
@media(max-height:500px) {
  .hp-pref :is(.pref-head,.pref-foot) {padding-block:6px}
  .hp-pref nav {margin-top:4px}
  .hp-pref .pref-foot p {margin-top:4px}
}
/* Shared HA clocks use an isolated draft. Keep the existing drawer and its
   sticky actions usable at phone widths with the virtual keyboard open. */
.hp-pref [data-pref-hours]{color:var(--accent);font-size:13px;padding:0 10px}
.hp-pref [data-pref-hours] ha-icon{--mdc-icon-size:16px}
.hp-pref .hour-field{display:flex;flex-direction:column;flex:1;gap:6px;color:var(--muted);font-size:13px;width:100%}
.hp-pref .hour-field :is(select,input){font:600 14px/1.3 system-ui;color:white;width:100%;min-height:44px;background:#1f1d27;border-radius:12px;padding:8px 10px;border:1px solid var(--line)}
.hp-pref .hour-field input{font-size:16px;font-weight:600;letter-spacing:-.02em}
.hp-pref input:focus-visible{outline:2px solid var(--accent)}
.hp-pref .hour-field strong{display:flex;align-items:center;color:var(--gold);font-size:20px;min-height:44px}
.hp-pref .hour-row,.hp-pref .hour-step,.hp-pref .hour-review{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px}
.hp-pref .hour-review{font-size:13px;flex-wrap:wrap;margin:5px 0}
.hp-pref .hour-review span{color:var(--gold);font-variant-numeric:tabular-nums}
.hp-pref section.hour-slot,.hp-pref .hour-preview,.hp-pref .hour-slot{background:#ffffff08;padding:14px;border:1px solid var(--line);border-radius:17px;margin-top:13px}
.hp-pref .hour-preview{background:#17151e88;font-variant-numeric:tabular-nums}
.hp-pref .hour-preview b{color:var(--gold);font-size:14px}
.hp-pref .hour-preview small,.hp-pref .hour-step small{color:var(--muted);font-size:12px}
.hp-pref .hour-band{position:relative;margin:21px 2px 13px;height:5px;background:linear-gradient(to right,#78709a,#aaa0bf 30%,#bb9774 43%,#cda675 63%,#8880a4 75%);border-radius:7px}
.hp-pref .hour-band i{position:absolute;height:5px;background:var(--gold);box-shadow:0 0 9px #ffcd7066;border-radius:5px}
.hp-pref .hour-band i:after{content:'';position:absolute;right:-2px;top:-3px;border-radius:50%;width:7px;height:7px;background:#39303c;border:2px solid var(--gold)}
.hp-pref .hour-band b{position:absolute;bottom:-3px;width:2px;height:21px;background:linear-gradient(transparent,white)}
.hp-pref .hour-band b:after{content:'';position:absolute;bottom:2px;left:-3px;width:8px;height:8px;border-radius:50%;background:white;box-shadow:0 0 0 2px #4e4256}
.hp-pref .hour-slot h3{display:flex;align-items:center;gap:7px;font-size:15px}
.hp-pref .hour-slot ha-icon{color:var(--gold);--mdc-icon-size:18px}
.hp-pref .hour-step>div{display:flex;align-items:center;background:#211e2a;border-radius:12px}
.hp-pref .hour-step input{color:white;background:none;border:0;text-align:center;width:50px;min-height:42px;font:600 17px system-ui;appearance:textfield}
.hp-pref .hour-step input::-webkit-inner-spin-button{appearance:none}
.hp-pref .hour-step button,.hp-pref button.hour-switch{min-width:44px;padding:0;background:none;border:0;font-size:18px}
.hp-pref .hour-switch i{width:42px;height:25px;border-radius:17px;background:#696577;padding:4px}
.hp-pref .hour-switch i:after{content:'';display:block;width:17px;height:17px;border-radius:50%;background:#fff}
.hp-pref .hour-switch[aria-checked=true] i{background:var(--accent)}
.hp-pref .hour-switch[aria-checked=true] i:after{transform:translateX(17px);background:#342840}
.hp-pref .hour-line{border-top:1px solid var(--line);padding-top:10px;margin-top:10px}
.hp-pref .hour-save:enabled{color:#2e243b;background:var(--accent)}
.hp-pref .hour-save{flex:1.75!important;font-weight:650}
.hp-pref .hour-save:enabled:hover{background:#eee5ff}
.hp-pref .hour-error{color:#ffb6b0}
@media(max-width:450px){
  .hp-pref .pref-top:has([data-pref-hours]) h2{font-size:17px}
  .hp-pref [data-pref-hours] ha-icon,.hp-pref .pref-top:has([data-pref-hours]) h2 ha-icon{display:none}
  .hp-pref .pref-top:has([data-pref-hours]){gap:4px}
  .hp-pref .pref-top [data-pref-yaml],.hp-pref [data-pref-hours]{padding:0 7px;font-size:12px}
  .hp-pref .pref-pickers:has(.hour-field){flex-direction:row}
  .hp-pref section.hour-slot,.hp-pref .hour-preview{padding:10px}
  .hp-pref .hour-step button{min-width:39px}
  .hp-pref .hour-step input{width:39px}
}
`;

// src/candidate/home-plan-program.css
var home_plan_program_default = '/* The shared schedule editor lives inside the existing native preferences dialog. */\ndialog.hp-program {\n  --accent:#ffd387; --muted:#c4c1d3; --pg-well:#191923; --pg-warn:#ffb5ab;\n  width:min(1090px,100vw); background:#20202a; font-variant-numeric:tabular-nums;\n}\n.hp-program .pref-head {background:linear-gradient(110deg,#34313f,#292934)}\n.hp-program .pref-body {padding:0}\n.hp-program .pref-foot {background:#292934}\n.hp-program .pref-body :is(button,input,select) {border-radius:11px}\n.hp-program .pref-body :is(input,select) {accent-color:var(--accent);font:inherit;color:inherit}\n.hp-program .pref-body :is(select,input:not([type=range],[type=checkbox])) {\n  background:var(--pg-well);padding:0 12px;border:1px solid #ffffff24;min-height:44px;width:100%;\n}\n.hp-program .pref-body ha-icon {--mdc-icon-size:19px;width:19px;height:19px;flex:none}\n.hp-program .pref-body :is(b,strong,h3,h4) {font-weight:620;letter-spacing:-.02em}\n.hp-program .pref-body h4 {margin:0;font-size:16px}\n.hp-program .pref-body h3 {scroll-margin-top:16px}\n.hp-program .pref-body small {color:var(--muted);font-size:12px}\n.hp-program .pref-body p {margin:0}\n.hp-program .pg-row {display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}\n.hp-program .pg-layout {display:grid;grid-template-columns:30% minmax(0,1fr);min-height:100%}\n.hp-program .pg-side {\n  display:flex;flex-direction:column;gap:16px;padding:20px 16px;\n  background:#262630;border-right:1px solid var(--line);\n}\n.hp-program .pg-side select {font-size:16px;flex:none;font-weight:600;min-height:50px}\n.hp-program .pg-label {\n  color:var(--muted);text-transform:uppercase;letter-spacing:.11em;font-size:11.5px;\n  font-weight:650;padding-inline:5px;\n}\n.hp-program .pg-lamps,.hp-program .pg-slots {display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}\n.hp-program .pg-lamp {\n  border:1px solid transparent;border-radius:15px;display:flex;align-items:center;\n  gap:4px;padding-right:7px;background:#ffffff05;\n}\n.hp-program .pg-lamp[data-selected] {color:#ffe0a6;border-color:#ffca786b;background:linear-gradient(115deg,#514130,#3f3530)}\n.hp-program .pg-lamp[data-selected] small {color:inherit}\n.hp-program .pg-lamp .pg-pick {\n  flex:1;text-align:left;justify-content:flex-start;gap:10px;padding:11px 5px 11px 10px;\n  background:none;border:0;overflow-wrap:anywhere;\n}\n.hp-program .pg-pick small {display:block;margin-top:3px}\n.hp-program .pg-icon {\n  color:var(--muted);display:grid;place-items:center;flex:none;background:#ffffff0b;\n  width:40px;height:40px;border-radius:13px;\n}\n.hp-program .pg-icon ha-icon {--mdc-icon-size:22px;width:22px;height:22px}\n.hp-program .pg-icon[data-enabled],.hp-program .pg-add {\n  background:#ffcb7616;color:var(--accent);border-color:#ffd48640;\n}\n.hp-program .pg-legend {\n  margin-top:auto;padding:13px;background:#abaff30b;color:var(--muted);font-size:13px;\n  border-radius:14px;display:flex;align-items:flex-start;gap:9px;\n}\n.hp-program .pg-main {padding:22px var(--pad);display:grid;align-content:start;gap:16px;overflow-wrap:anywhere}\n.hp-program .pg-title {display:flex;gap:13px;align-items:center}\n.hp-program .pg-title .pg-icon {height:59px;width:59px;border-radius:18px;border:1px solid #ffffff0f}\n.hp-program .pg-title .pg-icon[data-enabled] {background:radial-gradient(#fac57640,transparent 71%),#352f2d}\n.hp-program .pg-title ha-icon {--mdc-icon-size:31px;width:31px;height:31px}\n.hp-program .pg-title h3 {font-size:clamp(20px,2.2vw,26px);line-height:1.2}\n.hp-program .pg-title p {margin-top:5px}\n.hp-program .pg-title b,.hp-program .pg-highlight {color:var(--accent)}\n.hp-program .pg-profile,.hp-program .pg-tabs,.hp-program .pg-tools {display:flex;align-items:center;gap:10px}\n.hp-program .pg-tabs {gap:3px;background:#171721;flex:1;padding:4px;border-radius:14px;border:1px solid var(--line)}\n.hp-program .pg-tabs button {\n  min-height:40px;flex:1;padding-inline:4px;border:0;border-radius:10px;background:none;\n  color:var(--muted);white-space:nowrap;font-size:13px;font-weight:570;\n}\n.hp-program .pg-tabs button[aria-pressed=true] {color:white;background:#464351}\n.hp-program .pg-tabs small {background:#ffffff0d;font-size:11px;padding:2px 6px;border-radius:7px}\n.hp-program .pg-tabs [aria-pressed=true] small {color:var(--accent);background:#ffce7f1a}\n.hp-program .pg-graph {\n  position:relative;border:1px solid #acb6ed27;overflow:hidden;padding:14px 19px;\n  border-radius:17px;background:linear-gradient(#1d223d,#25273e 65%,#212133);\n}\n.hp-program .pg-graph h4 {font-size:15px}\n.hp-program .pg-graph .pg-status {\n  border-radius:24px;padding:5px 10px;background:#1117286b;font-size:12px;\n  display:inline-flex;align-items:center;gap:6px;max-width:100%;\n}\n.hp-program .pg-status ha-icon {--mdc-icon-size:16px;width:16px;height:16px}\n.hp-program .pg-plot {position:relative;height:112px;margin:6px 6px 0}\n.hp-program .pg-plot svg {position:absolute;inset:0;width:100%;height:100%;overflow:visible;stroke:none}\n.hp-program .pg-plot input {position:absolute;inset:0;margin:0;width:100%;height:100%;opacity:0;cursor:ew-resize}\n.hp-program .pg-plot:focus-within {outline:2px dashed var(--accent);outline-offset:3px;border-radius:5px}\n.hp-program .pg-star {position:absolute;background:white;border-radius:50%;width:2px;height:2px;box-shadow:0 0 4px #a5aaff}\n.hp-program .pg-sun {\n  position:absolute;border-radius:50%;top:14%;width:14px;height:14px;transform:translate(-50%,-50%);\n  background:#ffe4a0;box-shadow:0 0 0 5px #ffe4a01a,0 0 16px 7px #f7bd6077;\n}\n.hp-program .pg-event {\n  position:absolute;bottom:40%;transform:translateX(-50%);white-space:nowrap;\n  font-size:12px;color:#ffe0b7;text-shadow:0 1px 5px #1c1c2a;\n}\n.hp-program .pg-band {height:5px;position:absolute;inset:auto 0 9px;border-radius:8px;background:#aeb8ef30}\n.hp-program .pg-band i {position:absolute;height:100%;border-radius:8px;box-shadow:0 0 10px #ffc56555;background:#ffd281}\n.hp-program .pg-band i:before,.hp-program .pg-band i:after {\n  content:"";position:absolute;top:50%;width:8px;height:8px;border-radius:50%;transform:translate(-50%,-50%);\n  background:#ffd681;\n}\n.hp-program .pg-band i:after {left:100%;background:#353046;border:2px solid #ffd681;width:6px;height:6px}\n.hp-program .pg-band[data-paused] i {opacity:.4}\n.hp-program .pg-pointer {position:absolute;top:22px;bottom:2px;width:1.5px;transform:translateX(-50%);background:white}\n.hp-program .pg-pointer:before {\n  content:"";position:absolute;bottom:3px;left:50%;transform:translateX(-50%);\n  background:#fff;border-radius:50%;height:12px;width:12px;box-shadow:0 0 0 4px #ffffff24;\n}\n.hp-program .pg-clock {position:absolute;top:0;transform:translateX(-50%);background:#fff;color:#252439;border-radius:7px;padding:3px 7px;font-size:12px}\n.hp-program .pg-ticks {display:flex;justify-content:space-between;font-size:11px;color:#c2c5dc}\n.hp-program .pg-hint {margin-top:7px;font-size:12px;color:var(--muted)}\n.hp-program .pg-slot {\n  border-radius:15px;border:1px solid #ffffff15;background:#2c2c38;\n  display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;padding:8px;\n}\n.hp-program .pg-slot .pg-time {\n  display:flex;justify-content:flex-start;gap:10px;text-align:left;background:none;border:0;\n  padding:4px 7px;min-height:55px;overflow-wrap:anywhere;\n}\n.hp-program .pg-time strong {font-size:17px}\n.hp-program .pg-time small {display:block;margin-top:3px}\n.hp-program .pg-time em {font-size:12px;font-style:normal;color:#d9ceff;white-space:nowrap}\n.hp-program .pg-time .pg-action {display:inline-flex;align-items:center;gap:6px;color:var(--muted);margin-left:auto;font-size:13px;max-width:40%}\n.hp-program .pg-time .pg-action ha-icon {--mdc-icon-size:16px;width:16px;height:16px}\n.hp-program .pg-slot[data-paused] .pg-time {color:var(--muted)}\n.hp-program .pg-tools {gap:1px}\n.hp-program .pg-tools button {border:none;background:none;width:42px;padding:0;color:var(--muted)}\n.hp-program .pg-tools [data-program-remove]:hover:enabled,.hp-program .pg-danger {\n  background:#ff796b1a;color:var(--pg-warn);border-color:#ff867c36;\n}\n.hp-program .pg-empty {border:1px dashed #ffffff33;border-radius:15px;text-align:center;padding:24px 12px}\n.hp-program .pg-empty p {margin-top:5px}\n.hp-program .pg-empty ha-icon {color:var(--accent);display:block;margin:0 auto 8px}\n.hp-program .pg-box {\n  display:grid;gap:15px;background:#ffffff05;border-radius:16px;border:1px solid var(--line);padding:17px;\n}\n.hp-program .pg-box fieldset {margin:0;padding:0;border:0}\n.hp-program .pg-box legend {padding:0 0 7px;font-weight:600}\n.hp-program .pg-inputs,.hp-program .pg-choices {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n.hp-program .pg-choices button[aria-pressed=true] {border-color:#ffd48677;color:var(--accent);background:#ffcb7616}\n.hp-program .pg-shift {display:flex;gap:6px;align-items:center}\n.hp-program .pg-shift select {flex:1 1 98px}\n.hp-program .pg-shift input[type=number] {flex:1 1 66px;padding:0 6px;min-width:58px}\n.hp-program .pg-box input[type=range] {width:100%;height:31px;margin:4px 0 0;cursor:ew-resize}\n.hp-program .pg-box input[type=checkbox] {width:20px;height:20px;flex:none}\n.hp-program .pg-check {display:flex;align-items:center;gap:8px;cursor:pointer;min-height:44px}\n.hp-program .pg-check small {margin-left:auto}\n.hp-program .pg-summary {padding:12px;border-radius:12px;background:#ffcd700e;border:1px solid #ffcf8327}\n.hp-program .pg-summary strong {color:var(--accent);font-size:19px}\n.hp-program .pg-summary p {margin-top:4px}\n.hp-program .pg-summary[data-invalid],.hp-program .pg-alert {color:var(--pg-warn);background:#ff796b11;border-color:#ff867c36}\n.hp-program .pg-alert {font-size:13px;border-radius:11px;padding:12px}\n.hp-program .pg-return {display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}\n.hp-program .pg-accept:enabled,.hp-program .pg-accept:enabled:hover {\n  background:var(--accent);color:#2c2212;font-weight:630;\n}\n.hp-program .pref-foot .pref-buttons {justify-content:flex-end}\n.hp-program .pref-foot button {border-radius:13px;flex:0 1 auto}\n.hp-program .pref-foot {display:flex;align-items:center;justify-content:space-between;gap:14px}\n.hp-program .pref-foot p {text-align:left;margin:0;font-size:12px;overflow:auto;max-height:17dvh}\n.hp-program .pref-foot .pref-buttons {flex:none}\n@media(min-width:761px) {\n  .hp-program .pg-layout {height:100%}\n  .hp-program :is(.pg-side,.pg-main) {overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain}\n}\n@media(max-width:1020px) {\n  .hp-program .pg-layout {grid-template-columns:minmax(250px,31%) minmax(0,1fr)}\n  .hp-program .pg-side {padding-inline:10px}\n  .hp-program .pg-main {padding:16px}\n  .hp-program .pg-time .pg-icon,.hp-program .pg-copy-text {display:none}\n  .hp-program .pg-slot .pg-time {flex-direction:column;align-items:start;gap:3px}\n  .hp-program .pg-time .pg-action {margin-left:0;max-width:none;font-size:12px}\n  .hp-program .pg-graph {padding:12px}\n}\n@media(max-width:870px) {\n  .hp-program .pg-tabs small {display:none}\n  .hp-program .pg-inputs {grid-template-columns:minmax(0,1fr)}\n  .hp-program .pg-lamp .pg-pick {padding:8px 0 8px 6px;gap:7px}\n  .hp-program .pg-time strong {font-size:15px}\n}\n@media(max-width:760px) {\n  .hp-program .pg-layout {display:block}\n  .hp-program .pg-layout[data-editing] .pg-side {display:none}\n  .hp-program .pg-side {padding:12px;gap:9px;border-right:none;border-bottom:1px solid var(--line)}\n  .hp-program .pg-side select {min-height:45px}\n  .hp-program .pg-lamps {gap:4px}\n  .hp-program .pg-lamp .pg-pick {padding-block:5px}\n  .hp-program .pg-pick .pg-icon {width:32px;height:32px;border-radius:11px}\n  .hp-program .pg-pick .pg-meta {display:flex;gap:2px 9px;justify-content:space-between;align-items:baseline;flex:1;flex-wrap:wrap}\n  .hp-program .pg-pick small {margin:0;font-size:11px}\n  .hp-program .pg-legend {display:none}\n  .hp-program .pg-main {padding:16px 12px;gap:13px}\n  .hp-program .pg-box {padding:13px;gap:12px}\n  .hp-program .pg-box :is(select,input) {font-size:16px}\n  .hp-program .pg-slot {gap:4px;padding-inline:5px}\n  .hp-program .pg-event {font-size:11px}\n  .hp-program .pref-foot {display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding-top:10px}\n  .hp-program .pref-foot p {text-align:center}\n  .hp-program .pref-foot button {flex:1}\n  .hp-program .pg-title .pg-icon {width:48px;height:48px}\n  .hp-program .pg-profile {gap:6px}\n  .hp-program [data-program-copy] {padding:0;width:44px;flex:none}\n}\n@media(max-width:400px) {\n  .hp-program .pg-title .pg-icon,.hp-program .pg-choices ha-icon {display:none}\n  .hp-program .pg-tabs button {font-size:12px;padding-inline:2px}\n  .hp-program .pg-time strong {font-size:14px}\n  .hp-program .pg-slot .pg-tools button {width:37px;min-width:37px}\n  .hp-program .pg-slot .hour-switch i {flex:none;scale:.84}\n  .hp-program .pg-add,.hp-program .pg-choices button,.hp-program .pg-return button {font-size:13px;padding:4px 9px}\n  .hp-program .pg-return {gap:6px}\n}\n@media(max-height:500px) {\n  .hp-program .pref-foot {padding-block:5px;gap:4px}\n}\n';

// src/candidate/home-plan-compact-status.js
var levels = [
  ["priority", "alert-circle-outline", (n7) => n7 > 1 ? "alertes" : "alerte"],
  ["battery", "battery-alert-variant-outline", (n7) => n7 > 1 ? "piles faibles" : "pile faible"],
  ["maintenance", "wrench-outline", (n7) => n7 > 1 ? "entretiens" : "entretien"],
  ["ready", "check-circle-outline", () => "à récupérer"],
  ["info", "information-outline", () => "en service"]
];
var glyph = (name) => b2`<ha-icon icon=${"mdi:" + name} aria-hidden="true"></ha-icon>`;
function occupancy(card, room) {
  const id = room.presence_entity;
  if (!id || room.excluded_entities?.includes(id)) return A;
  const state = card._state(id)?.state;
  const label2 = state === "on" ? "Présence détectée" : state === "off" ? "Aucune présence" : "Présence indisponible";
  const style = state === "on" ? "occupied" : state === "off" ? "vacant" : "missing";
  return b2`<button data-room-presence=${id} class=${"room-chip " + style}
      title=${card._name(id)} @click=${() => card._more(id)}>
    ${glyph("motion-sensor")}<span aria-live="polite">${label2}</span>
  </button>`;
}
function roomStatus(card, room) {
  const notices = card._roomNotices(room);
  const presence = occupancy(card, room);
  if (!notices.length && presence === A) return A;
  const active = card._compactNotice;
  const selected = active?.room === room.id ? active.level : null;
  const rows = notices.filter((n7) => n7.level === selected);
  const panel = "signals-" + card._instance;
  const close = () => {
    card._compactNotice = null;
    card.renderRoot.querySelector("[data-room-notice][aria-expanded=true]")?.focus();
  };
  return b2`<div class="room-status">
    <div class="room-signals" role="group" aria-label="Présence et signalements">
      ${presence}
      ${levels.map(([level, icon6, label2]) => {
    const count2 = notices.filter((n7) => n7.level === level).length;
    if (!count2) return A;
    return b2`<button class=${"room-chip " + level} data-room-notice=${level}
          aria-expanded=${selected === level} aria-controls=${panel}
          @click=${() => {
      card._compactNotice = selected === level ? null : { room: room.id, level };
    }}>
          ${glyph(icon6)}${count2} ${label2(count2)}
        </button>`;
  })}
    </div>
    <div id=${panel} class="signal-panel" ?hidden=${!rows.length}
      @keydown=${(e6) => {
    if (e6.key === "Escape") {
      e6.stopPropagation();
      close();
    }
  }}>
      <div class="line"><strong>À suivre</strong><button class="pill" @click=${close}>Fermer</button></div>
      ${rows.map((n7) => b2`<button class="signal-item" data-notice=${n7.key} @click=${() => card._more(n7.entity)}>
        <span><b>${n7.label}</b><small>${n7.details.join(" · ")}</small></span>${glyph("chevron-right")}
      </button>`)}
    </div>
  </div>`;
}

// src/candidate/home-plan-climate.js
var bad = /* @__PURE__ */ new Set(["unknown", "unavailable"]);
var presetLabel = (value) => ({ auto: "Auto", comfort: "Confort", eco: "Éco", anti_frost: "Hors-gel", frost_protection: "Hors-gel", stop: "STOP", off: "Arrêt", none: "Sans profil", away: "Absent", home: "Présent", sleep: "Nuit", boost: "Boost" })[String(value).toLowerCase()] || value;
var modeLabel = (value) => ({ heat: "Chauffage", auto: "Auto", off: "Éteint", cool: "Climatisation" })[value] || value;
var numeric = (v3) => typeof v3 === "number" && Number.isFinite(v3) ? v3 : null;
function climateInfo(state) {
  const a3 = state?.attributes || {}, available2 = !!state && !bad.has(state.state), f4 = a3.supported_features || 0, current = numeric(a3.current_temperature), target = numeric(a3.temperature), min = numeric(a3.min_temp), max = numeric(a3.max_temp), step = numeric(a3.target_temp_step) > 0 ? a3.target_temp_step : 0.5;
  const order = { auto: 0, comfort: 1, eco: 2, anti_frost: 3, frost_protection: 3, stop: 4, off: 4 };
  const presets = f4 & 16 && Array.isArray(a3.preset_modes) ? [...new Set(a3.preset_modes.filter((x2) => typeof x2 === "string" && x2.toLowerCase() !== "none"))].sort((a4, b3) => (order[a4.toLowerCase()] ?? 9) - (order[b3.toLowerCase()] ?? 9)) : [];
  const modes2 = Array.isArray(a3.hvac_modes) ? a3.hvac_modes.filter((x2) => ["heat", "auto", "off"].includes(x2)) : [];
  const stopped = state?.state === "off", enabled = available2 ? !stopped : null, action = a3.hvac_action, conflict = available2 && stopped && ["heating", "cooling"].includes(action);
  const status = !available2 ? "unavailable" : conflict ? "conflict" : stopped ? "off" : action === "heating" ? "heating" : action === "cooling" ? "cooling" : ["idle", "off"].includes(action) ? "idle" : "enabled";
  const label2 = { unavailable: state?.state === "unknown" ? "État inconnu" : "Indisponible", conflict: "Éteint · À vérifier", off: "Éteint", heating: "Activé · En chauffe", cooling: "Activé · Refroidit", idle: "Activé · Au repos", enabled: "Activé · Activité inconnue" }[status];
  return { available: available2, enabled, current: available2 ? current : null, target: available2 ? target : null, min, max, step, presets, modes: modes2, status, label: label2, preset: a3.preset_mode, action, canSet: available2 && !!(f4 & 1) && target !== null && min !== null && max !== null && max > min };
}
function climateCommand(state, action, data = {}) {
  const info = climateInfo(state);
  if (!info.available) return null;
  if (action === "set_temperature") return info.canSet && typeof data.temperature === "number" && Number.isFinite(data.temperature) && data.temperature >= info.min && data.temperature <= info.max ? { temperature: data.temperature } : null;
  if (action === "set_preset_mode") return info.presets.includes(data.preset_mode) ? { preset_mode: data.preset_mode } : null;
  if (action === "set_hvac_mode") return info.modes.includes(data.hvac_mode) ? { hvac_mode: data.hvac_mode } : null;
  return null;
}
function climateIncrement(state, direction, base) {
  const i7 = climateInfo(state);
  if (!i7.canSet || ![1, -1].includes(direction)) return null;
  const start = numeric(base) ?? i7.target;
  return Math.round(Math.min(i7.max, Math.max(i7.min, start + direction * i7.step)) * 1e3) / 1e3;
}

// src/candidate/home-plan-media.js
var known = (s6) => !!s6 && !["unknown", "unavailable", ""].includes(s6.state);
var text = (v3) => String(v3 ?? "").toLowerCase().replace(/[ _-]/g, "");
function isArtMode(s6) {
  const value = s6?.attributes?.art_mode_status;
  return value === true || ["on", "true", "art", "artmode"].includes(text(value)) || [s6?.attributes?.app_id, s6?.attributes?.source].some((v3) => ["art", "artmode", "com.samsung.tv.art"].includes(text(v3)));
}
function mediaPolicy(id, options2 = []) {
  return options2.find((p4) => p4.entity === id || p4.aliases?.includes(id)) || {};
}
function mediaPresentation(id, getState, options2 = []) {
  const policy = mediaPolicy(id, options2), source2 = policy.state_entity || id, s6 = getState(source2), available2 = known(s6), art = available2 && isArtMode(s6), active = available2 && !art && ["on", "playing", "paused", "buffering"].includes(s6.state);
  return { policy, state: s6, available: available2, art, active, label: !available2 ? s6?.state === "unavailable" ? "Indisponible" : "État inconnu" : art ? "Mode Art" : active ? "En service" : "Éteint" };
}
function mediaCommand(id, action, getState, options2 = []) {
  if (!["turn_on", "turn_off"].includes(action)) return null;
  const view2 = mediaPresentation(id, getState, options2), entity = view2.policy.command_entity || id, target = getState(entity);
  if (!view2.available || !known(target) || !(target.attributes?.supported_features & (action === "turn_on" ? 128 : 256))) return null;
  if (action === "turn_off" && view2.policy.off_service === "samsungtv_smart.set_art_mode") return view2.art ? null : { entity, domain: "samsungtv_smart", action: "set_art_mode", data: { entity_id: entity }, nativeTarget: false };
  return { entity, domain: "media_player", action, data: {}, nativeTarget: true };
}

// src/candidate/home-plan-compact-extras.js
function contact(card, id) {
  const value = card._state(id)?.state;
  const label2 = value === "on" ? "Ouverte" : value === "off" ? "Fermée" : value === "unavailable" ? "Indisponible" : "État inconnu";
  const tone = value === "on" ? "open" : value === "off" ? "closed" : "missing";
  return b2`<button class=${"extra-contact " + tone} data-opening=${id}
    @click=${() => card._more(id)}>
    ${card._entityIcon(id)}
    <span><b>${card._name(id)}</b><small>${label2}</small></span>
  </button>`;
}
function heating(card, ids, first) {
  const labels2 = ids.map((id) => {
    const info = climateInfo(card._state(id));
    return info.target === null ? info.label : "Consigne " + card._degree(info.target) + " · " + info.label;
  });
  return b2`<details class="extra-heating" data-room-group="climate" ?open=${first || card._mode === "temperature"}>
    <summary data-room-climate>
      <ha-icon icon="mdi:thermostat" aria-hidden="true"></ha-icon>
      <span><b>Chauffage</b><small>${labels2.join(" / ")}</small></span>
      <ha-icon icon="mdi:chevron-down" aria-hidden="true"></ha-icon>
    </summary>
    ${c4(ids, (id) => id, (id) => card._thermostat(id, ids.length > 1))}
    ${card._config.room_only ? A : b2`<button class="pill" data-floor-climate
      @click=${(e6) => card._openFloorClimate(e6.currentTarget)}>Chauffage du niveau</button>`}
  </details>`;
}
function readings(card, ids) {
  const preferred = /* @__PURE__ */ new Set(["humidity", "carbon_dioxide", "illuminance", "pm25", "temperature"]);
  const candidates = ids.filter((id) => /^(?:sensor|binary_sensor|switch|fan)\./.test(id));
  const rank = (id) => preferred.has(card._state(id)?.attributes?.device_class) ? 0 : 1;
  return candidates.sort((a3, b3) => rank(a3) - rank(b3)).slice(0, 3);
}
function compactDevices(card, room, openings) {
  const ids = card._entities(room);
  const climates = card._climates(room).filter((id) => !room.excluded_entities?.includes(id));
  const occupied = /* @__PURE__ */ new Set([...openings, room.opening_group, room.presence_entity, card._temperature(room)]);
  const remaining = ids.filter((id) => !occupied.has(id) && !/^(?:climate|light|cover)\./.test(id));
  const preferred = room.favorite_entities?.map((id) => mediaPolicy(id, card._config.media_options).entity || id);
  const shortcuts = preferred ? [...new Set(preferred)].filter((id) => remaining.includes(id)) : remaining.filter((id) => /^(?:fan|vacuum|media_player)\./.test(id)).slice(0, 3);
  const players = shortcuts.filter((id) => id.startsWith("media_player."));
  const devices = shortcuts.filter((id) => !id.startsWith("media_player."));
  const fallback = !openings.length && !climates.length && !shortcuts.length && !card._lights(room).length && !card._covers(room).length;
  const other = fallback ? readings(card, remaining) : devices;
  const sections = {};
  if (openings.length) sections.openings = b2`<section class="extra-openings" aria-label="Ouvertures" data-room-group="openings">
      ${c4(openings, (id) => id, (id) => contact(card, id))}
    </section>`;
  if (other.length) sections.favorites = b2`<section class="extra-devices" data-room-group="favorites" aria-label=${fallback ? "Données de la pièce" : "Accès rapides"}>
      ${c4(other, (id) => id, (id) => card._equipment(id))}
    </section>`;
  if (players.length) sections.media = b2`<section class="extra-media" data-room-group="media" aria-label="Multimédia">
      ${c4(players, (id) => id, (id) => card._mediaControl(id))}
    </section>`;
  if (climates.length) sections.climate = heating(card, climates, room.section_order?.[0] === "climate");
  if (fallback && !other.length) sections.favorites = ids.length ? b2`<button class="pill" @click=${() => {
    const list = card.renderRoot.querySelector(".equipment");
    if (!list) return;
    list.open = true;
    list.querySelector("summary")?.focus();
    list.scrollIntoView({ block: "nearest" });
  }}>Consulter les équipements</button>` : b2`<p>Aucun équipement associé à cette pièce.</p>`;
  return sections;
}

// node_modules/lit-html/async-directive.js
var s5 = (i7, t6) => {
  const e6 = i7._$AN;
  if (void 0 === e6) return false;
  for (const i8 of e6) i8._$AO?.(t6, false), s5(i8, t6);
  return true;
};
var o7 = (i7) => {
  let t6, e6;
  do {
    if (void 0 === (t6 = i7._$AM)) break;
    e6 = t6._$AN, e6.delete(i7), i7 = t6;
  } while (0 === e6?.size);
};
var r5 = (i7) => {
  for (let t6; t6 = i7._$AM; i7 = t6) {
    let e6 = t6._$AN;
    if (void 0 === e6) t6._$AN = e6 = /* @__PURE__ */ new Set();
    else if (e6.has(i7)) break;
    e6.add(i7), c5(t6);
  }
};
function h4(i7) {
  void 0 !== this._$AN ? (o7(this), this._$AM = i7, r5(this)) : this._$AM = i7;
}
function n5(i7, t6 = false, e6 = 0) {
  const r6 = this._$AH, h5 = this._$AN;
  if (void 0 !== h5 && 0 !== h5.size) if (t6) if (Array.isArray(r6)) for (let i8 = e6; i8 < r6.length; i8++) s5(r6[i8], false), o7(r6[i8]);
  else null != r6 && (s5(r6, false), o7(r6));
  else s5(this, i7);
}
var c5 = (i7) => {
  i7.type == t3.CHILD && (i7._$AP ??= n5, i7._$AQ ??= h4);
};
var f3 = class extends i5 {
  constructor() {
    super(...arguments), this._$AN = void 0;
  }
  _$AT(i7, t6, e6) {
    super._$AT(i7, t6, e6), r5(this), this.isConnected = i7._$AU;
  }
  _$AO(i7, t6 = true) {
    i7 !== this.isConnected && (this.isConnected = i7, i7 ? this.reconnected?.() : this.disconnected?.()), t6 && (s5(this, i7), o7(this));
  }
  setValue(t6) {
    if (r4(this._$Ct)) this._$Ct._$AI(t6, this);
    else {
      const i7 = [...this._$Ct._$AH];
      i7[this._$Ci] = t6, this._$Ct._$AI(i7, this, 0);
    }
  }
  disconnected() {
  }
  reconnected() {
  }
};

// node_modules/lit-html/directives/ref.js
var o8 = /* @__PURE__ */ new WeakMap();
var n6 = e4(class extends f3 {
  render(i7) {
    return A;
  }
  update(i7, [s6]) {
    const e6 = s6 !== this.G;
    return e6 && this.rt(void 0), (e6 || this.lt !== this.ct) && (this.G = s6, this.ht = i7.options?.host, this.rt(this.ct = i7.element)), A;
  }
  rt(t6) {
    if (void 0 !== this.G) if (this.isConnected || (t6 = void 0), "function" == typeof this.G) {
      const i7 = this.ht ?? globalThis;
      let s6 = o8.get(i7);
      void 0 === s6 && (s6 = /* @__PURE__ */ new WeakMap(), o8.set(i7, s6)), void 0 !== s6.get(this.G) && this.G.call(this.ht, void 0), s6.set(this.G, t6), void 0 !== t6 && this.G.call(this.ht, t6);
    } else this.G.value = t6;
  }
  get lt() {
    return "function" == typeof this.G ? o8.get(this.ht ?? globalThis)?.get(this.G) : this.G?.value;
  }
  disconnected() {
    this.lt === this.ct && this.rt(void 0);
  }
  reconnected() {
    this.rt(this.ct);
  }
});

// src/candidate/home-plan-compact-schedule.js
var DAY = 86400;
var EXTRA = 30 * 60;
var invalid = /* @__PURE__ */ new Set([void 0, null, "", "unknown", "unavailable"]);
var hourText = (h5, m3) => String(h5).padStart(2, "0") + " h " + m3;
var cachedFormatter;
function wallSeconds(date, timeZone) {
  try {
    if (!cachedFormatter || cachedFormatter.timeZone !== timeZone) {
      const format = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
      });
      cachedFormatter = { timeZone, format };
    }
    const parts = cachedFormatter.format.formatToParts(date);
    const p4 = Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
    return Date.UTC(p4.year, p4.month - 1, p4.day, p4.hour, p4.minute, p4.second) / 1e3;
  } catch {
    return NaN;
  }
}
function timeSeconds(text3) {
  const match = /^(\d|[01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(text3);
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] || 0) : NaN;
}
function dateSeconds(text3) {
  const parts = /^(\d{4})-(\d\d)-(\d\d)[ T](.+)$/.exec(text3);
  return parts ? Date.UTC(+parts[1], +parts[2] - 1, +parts[3]) / 1e3 + timeSeconds(parts[4]) : NaN;
}
function eventText(status) {
  const text3 = String(status || "").trim().replace(/\s+/gu, " ");
  const [label2, detail = ""] = text3.split(/\s*·\s*/);
  const target = /(?:^|\s)(\d|[01]\d|2[0-3]):([0-5]\d)\b/.exec(text3);
  const targetTime = target ? hourText(target[1], target[2]) : "";
  const pending = /en cours/i.test(label2);
  const failed = /non confirm/i.test(label2);
  const duration = /^dans (\d+) (?:h (\d\d)|min)$/i.exec(detail);
  const minutes = duration ? duration[2] ? +duration[1] * 60 + Number(duration[2]) : +duration[1] : 0;
  return {
    title: invalid.has(status) ? "Horaire indisponible" : label2.replace(/\d{1,2}:\d\d/, targetTime),
    countdown: pending || failed || !duration ? "" : "D" + detail.slice(1),
    targetTime,
    pending,
    failed,
    minutes
  };
}
function scheduledLight({ lit, status, schedule: schedule2 = {}, getState, timeZone, now = /* @__PURE__ */ new Date() }) {
  const read2 = (id) => id ? getState(id)?.state : void 0;
  const enabled = schedule2.enabled_entity ? read2(schedule2.enabled_entity) : "on";
  if (enabled === "off") return null;
  const vacationMode = schedule2.vacation_mode_entity ? read2(schedule2.vacation_mode_entity) : "off";
  const vacation = vacationMode === "on" ? timeSeconds(read2(schedule2.vacation_entity)) : NaN;
  if (enabled !== "on" || vacationMode !== "off" && !Number.isFinite(vacation)) {
    return { title: "Horaire indisponible" };
  }
  const weekday = timeSeconds(read2(schedule2.weekday_entity));
  const weekend = timeSeconds(read2(schedule2.weekend_entity));
  const off = timeSeconds(read2(schedule2.off_entity));
  const exception = dateSeconds(read2(schedule2.extension_entity));
  const script = read2(schedule2.script_entity);
  const { minutes, ...event } = eventText(status);
  const clock3 = wallSeconds(now, timeZone);
  const today = Math.floor(clock3 / DAY) * DAY;
  const start = (day) => {
    if (vacationMode === "on") return day + vacation;
    const dow = new Date(day * 1e3).getUTCDay();
    return day + (dow === 0 || dow === 6 ? weekend : weekday);
  };
  const finish = (day) => day + off + (exception === day + off + EXTRA ? EXTRA : 0);
  const carry = exception === today - DAY + off + EXTRA && clock3 < exception;
  const extended = carry || exception === today + off + EXTRA && clock3 < exception;
  const baseTime = Number.isFinite(off) ? hourText(Math.floor(off / 3600), String(Math.floor(off / 60) % 60).padStart(2, "0")) : "";
  const canExtend = !!lit && !extended && !event.failed && !event.pending && minutes > 0 && Number.isFinite(exception) && script === "off" && clock3 < today + off && clock3 >= start(today);
  const onset = lit ? carry ? today - DAY : today : clock3 < start(today) ? today : today + DAY;
  const seconds = lit ? finish(onset) - start(onset) : start(onset) - finish(onset - DAY);
  const progress = seconds > 0 && minutes > 0 && !event.failed && !event.pending ? Math.min(100, 100 * minutes * 60 / seconds) : 0;
  let timeline2;
  if (timeZone && Number.isFinite(clock3) && (!invalid.has(status) || lit === null) && !event.failed && !event.pending && start(today) < today + off && Number.isFinite(exception)) {
    const periods = [];
    if (finish(today - DAY) > today) periods.push({ from: 0, to: finish(today - DAY) - today });
    periods.push({ from: start(today) - today, to: finish(today) - today });
    timeline2 = { today, cursor: clock3 - today, periods };
  }
  if (lit === null) return timeline2 ? { title: "Plages prévues", timeline: timeline2 } : null;
  return { ...event, baseTime, progress, extended: extended && !invalid.has(status), canExtend, timeline: timeline2 };
}
function clockLabel(offset) {
  return hourText(Math.floor(offset % DAY / 3600), String(Math.floor(offset % 3600 / 60)).padStart(2, "0"));
}
function remainingText(stamp, now) {
  const minutes = Math.ceil((stamp - now.getTime()) / 6e4);
  return "Dans " + (minutes < 60 ? minutes + " min" : Math.floor(minutes / 60) + " h " + String(minutes % 60).padStart(2, "0"));
}
function instant(value) {
  if (typeof value !== "string") return NaN;
  const match = /^(\d{4})-(\d\d)-(\d\d)[T ](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.exec(value);
  if (!match || new Date(Date.UTC(+match[1], +match[2] - 1, +match[3])).getUTCDate() !== +match[3]) return NaN;
  return Date.parse(value);
}
function lightProgram(state, lit, timeZone, now = /* @__PURE__ */ new Date()) {
  if (!timeZone || typeof state !== "string" || state.length > 255 || invalid.has(state)) return null;
  let pairs;
  try {
    pairs = JSON.parse(state.replaceAll("'", '"'));
  } catch {
    return null;
  }
  if (!Array.isArray(pairs)) return null;
  const clock3 = wallSeconds(now, timeZone);
  if (!Number.isFinite(clock3)) return null;
  const today = Math.floor(clock3 / DAY) * DAY;
  const offset = (stamp) => wallSeconds(new Date(stamp), timeZone) - today;
  const periods = [];
  let next = Infinity;
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    const [start, end] = pair.map(instant);
    if (!(start < end && end - start <= DAY * 1e3)) continue;
    const from = offset(start), to = offset(end);
    if (!(from < to) || to <= 0 || from >= 2 * DAY) continue;
    if (from < DAY) periods.push({ from: Math.max(0, from), to });
    const stamp = lit ? end : start;
    if (stamp > now.getTime() && (lit ? to : from) < 2 * DAY) next = Math.min(next, stamp);
  }
  periods.sort((a3, b3) => a3.from - b3.from);
  if (periods.some((p4, i7) => i7 && p4.from < periods[i7 - 1].to)) return null;
  if (!periods.length && !Number.isFinite(next)) return null;
  const timeline2 = { today, cursor: clock3 - today, periods, forecast: true };
  if (lit === null || !Number.isFinite(next)) return { title: "Plages prévues", timeline: timeline2 };
  const target = offset(next), targetTime = clockLabel(target);
  const title2 = (lit ? "Fin prévue" : "Début prévu") + (target >= DAY ? " demain" : "") + " à " + targetTime;
  return { title: title2, targetTime, countdown: remainingText(next, now), timeline: timeline2 };
}
function offDeadline(state, timeZone, now = /* @__PURE__ */ new Date()) {
  if (!timeZone || invalid.has(state?.state)) return null;
  const attr = state.attributes;
  const stamp = attr?.has_date && attr.has_time && Number.isFinite(attr.timestamp) ? attr.timestamp * 1e3 : instant(state.state);
  const clock3 = wallSeconds(now, timeZone);
  const today = Math.floor(clock3 / DAY) * DAY;
  if (!Number.isFinite(clock3) || !Number.isFinite(stamp) || stamp <= now.getTime()) return null;
  const cursor = clock3 - today, end = wallSeconds(new Date(stamp), timeZone) - today;
  if (end >= 2 * DAY) return null;
  const targetTime = clockLabel(end);
  const title2 = (end >= DAY ? "Extinction demain à " : "Extinction à ") + targetTime;
  const countdown = remainingText(stamp, now);
  const timeline2 = end > cursor ? { today, cursor, periods: [{ from: cursor, to: end }], remaining: true } : null;
  return { title: title2, targetTime, countdown, timeline: timeline2 };
}

// src/candidate/home-plan-solar.js
var DAY2 = 86400;
var RAD = Math.PI / 180;
var { sin, cos, tan, asin, acos } = Math;
function solarPosition(utc) {
  const t6 = (utc / DAY2 - 10957.5) / 36525;
  const mean = (280.46646 + t6 * (36000.76983 + t6 * 3032e-7)) % 360 * RAD;
  const anomaly = (357.52911 + t6 * (35999.05029 - t6 * 1537e-7)) * RAD;
  const e6 = 0.016708634 - t6 * (42037e-9 + t6 * 1267e-10);
  const omega = (125.04 - 1934.136 * t6) * RAD;
  const center = sin(anomaly) * (1.914602 - t6 * (4817e-6 + t6 * 14e-6)) + sin(2 * anomaly) * (0.019993 - 101e-6 * t6) + sin(3 * anomaly) * 289e-6;
  const apparent = mean + RAD * (center - 569e-5 - 478e-5 * sin(omega));
  const tilt = (23.439291 - t6 * 0.0130042 + 256e-5 * cos(omega)) * RAD;
  const y3 = tan(tilt / 2) ** 2;
  const equation = y3 * sin(2 * mean) - 2 * e6 * sin(anomaly) + 4 * e6 * y3 * sin(anomaly) * cos(2 * mean) - 0.5 * y3 * y3 * sin(4 * mean) - 1.25 * e6 * e6 * sin(2 * anomaly);
  return { declination: asin(sin(tilt) * sin(apparent)), correction: equation * 240 / RAD };
}
function horizon(elevation) {
  const angle = -16 / 60 - acos(6356900 / (6356900 + Math.max(0, elevation))) / RAD;
  const refraction = angle < -0.575 ? -20.772 / tan(angle * RAD) : 1735 + angle * (-518.2 + angle * (103.4 + angle * (-12.79 + angle * 0.711)));
  return sin((angle - refraction / 3600) * RAD);
}
function estimate(today, zone, latitude, longitude, elevation) {
  if (!Number.isFinite(latitude) || Math.abs(latitude) >= 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;
  const lat = latitude * RAD;
  const altitude = horizon(Number.isFinite(elevation) ? elevation : 0);
  const noon = today + DAY2 / 2 - longitude * 240;
  const localNoon = wallSeconds(new Date(noon * 1e3), zone);
  const anchor = noon + today - Math.floor(localNoon / DAY2) * DAY2;
  function crossing(direction) {
    let utc = anchor;
    for (let i7 = 0; i7 < 3; i7++) {
      const { declination: d3, correction } = solarPosition(utc);
      const hour = acos((altitude - sin(lat) * sin(d3)) / (cos(lat) * cos(d3)));
      if (!Number.isFinite(hour)) return NaN;
      utc = anchor - correction + direction * hour * 240 / RAD;
    }
    return wallSeconds(new Date(Math.round(utc) * 1e3), zone) - today;
  }
  return { rise: crossing(-1), set: crossing(1) };
}
var last;
function daylight(config, sunAttributes, today) {
  const { latitude, longitude, elevation, time_zone: zone } = config || {};
  if (!Number.isFinite(today) || today % DAY2 || !zone || typeof zone !== "string") return null;
  const { next_rising: rising, next_setting: setting } = sunAttributes || {};
  const key = [today, zone, latitude, longitude, elevation, rising, setting];
  if (last && key.every((part, i7) => part === last.key[i7])) return last.value;
  function event(value2) {
    if (typeof value2 !== "string" || !/(Z|[+-]\d\d:?\d\d)$/i.test(value2)) return null;
    const seconds = wallSeconds(new Date(value2), zone) - today;
    return seconds >= 0 && seconds < DAY2 ? seconds : null;
  }
  let rise = event(rising), set = event(setting);
  const estimated = rise === null || set === null;
  if (estimated) {
    const fallback = estimate(today, zone, latitude, longitude, elevation);
    rise ??= fallback?.rise;
    set ??= fallback?.set;
  }
  const value = rise >= 0 && rise < set && set < DAY2 ? Object.freeze({ rise, set, estimated }) : null;
  last = { key, value };
  return value;
}

// src/candidate/home-plan-compact-timeline.js
var DAY3 = 86400;
var pc = (seconds) => (seconds / DAY3 * 100).toFixed(4) + "%";
var pad = (n7) => String(n7).padStart(2, "0");
var time = (s6) => pad(Math.floor(s6 / 3600) % 24) + ":" + pad(Math.floor(s6 / 60) % 60);
var shortPeriod = ({ from, to }) => time(from) + " – " + time(to) + (to >= DAY3 ? " (+1 j)" : "");
var hours = [0, 6, 12, 18, 24];
var stars = Array.from({ length: 20 }, (_2, i7) => ({ x: (i7 * 31.61 + 2) % 100, y: i7 * 17 % 47 + 9 }));
var moon = w`<path d="M20 14a9 9 0 0 1-10-11A9 9 0 1 0 20 14Z"/>`;
var sun = w`<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>`;
function timelineClock(element) {
  this._stopTimeline?.();
  if (!element) return;
  let timer2;
  const refresh = () => {
    clearTimeout(timer2);
    if (document.hidden || !this.isConnected) return;
    this.requestUpdate();
    tick();
  };
  const tick = () => {
    timer2 = setTimeout(refresh, 6e4 - Date.now() % 6e4 + 5);
  };
  this._stopTimeline = () => {
    clearTimeout(timer2);
    document.removeEventListener("visibilitychange", refresh);
    this._stopTimeline = null;
  };
  document.addEventListener("visibilitychange", refresh);
  if (!document.hidden) tick();
}
function sky({ rise, set }, backdrop) {
  const x2 = rise / DAY3 * 1e3, y3 = set / DAY3 * 1e3;
  const blend = (t6) => "calc(" + pc(t6) + " + " + (1 - 2 * t6 / DAY3).toFixed(6) + " * var(--bleed))";
  const body = (position, symbol) => b2`<svg class=${symbol === moon ? "sky-moon" : "sky-sun"}
    viewBox="0 0 24 24" style=${"left:" + pc(position)}>${symbol}</svg>`;
  return b2`<div class="sky-haze" style=${"--rise:" + blend(rise) + ";--set:" + blend(set)}></div>
    <svg class="sky-arc" viewBox="0 0 1000 100" preserveAspectRatio="none">
      <path d=${backdrop ? `M${x2} 100 Q${(x2 + y3) / 2} -86 ${y3} 100` : `M${x2} 61 Q${(x2 + y3) / 2} -17 ${y3} 61`} vector-effect="non-scaling-stroke"/>
    </svg>
    ${stars.map((s6) => s6.x < x2 / 10 - 1 || s6.x > y3 / 10 + 1 ? b2`<i class="sky-star" style=${`left:${s6.x}%;top:${s6.y}%`}></i>` : A)}
    ${rise > 3600 ? body(rise / 2, moon) : A}${body((rise + set) / 2, sun)}
    ${set < DAY3 - 3600 ? body((set + DAY3) / 2, moon) : A}
    ${[rise, set].map((v3) => b2`<i class="sky-edge" style=${"left:" + pc(v3)}></i>`)}`;
}
function windowBar({ from, to }, micro) {
  return b2`<span class="time-period" style=${"left:" + pc(from) + ";right:" + pc(DAY3 - Math.min(to, DAY3))}>
    ${!micro && to <= DAY3 ? b2`<i class="time-stop"></i>` : A}
  </span>`;
}
function timeRail(card, light) {
  const { event, name, mode } = light;
  const micro = mode === "micro-barre", detailed = mode === "detaille";
  const { today, cursor, periods, remaining, forecast } = event.timeline;
  const solar = daylight(card.hass.config, card._state("sun.sun")?.attributes, today);
  const skyLabel = solar ? (solar.estimated ? "Soleil estimé" : "Soleil") + " · Lever " + time(solar.rise) + " · Coucher " + time(solar.set) : "Horaires solaires indisponibles";
  const ranges = periods.map(shortPeriod).join(" et ");
  const scheduled = remaining ? "Extinction prévue à " + time(periods[0].to) + (periods[0].to >= DAY3 ? " demain" : "") : forecast ? ranges ? "Plages prévues " + ranges : "Aucune plage aujourd’hui" : "Programme " + ranges;
  const label2 = [name, "Heure locale " + time(cursor), scheduled, skyLabel].join(" · ");
  return b2`<div class="timeline" role="img" aria-label=${label2} title=${label2}>
      <div class="day-band" aria-hidden="true">
        ${solar && !micro ? sky(solar, !detailed) : A}
        <div class="time-rail" style=${micro && solar ? "--rise:" + pc(solar.rise) + ";--set:" + pc(solar.set) : A}>
          ${periods.map((p4) => windowBar(p4, micro))}
        </div>
        <i class="time-cursor" style=${"left:" + pc(cursor)}></i>
      </div>
      ${detailed ? b2`<div class="day-hours" aria-hidden="true">${hours.map((h5) => b2`<span>${h5} h</span>`)}</div>` : A}
    </div>`;
}
function timeline(card, light, operation, clockIcon) {
  const { event } = light;
  const { periods, remaining } = event.timeline;
  const ranges = periods.map(shortPeriod).join(" et ");
  return b2`<div class="timer day-timer">
    ${timeRail(card, light)}
    <div class="line">
      <div class="time-info">
        <b class="inline">${clockIcon}${event.title}</b>
        <small>${event.countdown && Number.isFinite(event.progress) ? b2`<span role="progressbar" aria-label="Temps restant"
            aria-valuenow=${Math.round(event.progress)} aria-valuetext=${event.countdown}>${event.countdown}</span>` : event.countdown}${remaining || !ranges ? A : b2`<span class=${event.timeline.forecast ? "forecast-ranges" : A}>${event.countdown ? " · " : ""}${ranges}</span>`}</small>
      </div>
      ${operation}
    </div>
  </div>`;
}

// src/candidate/home-plan-hours.js
var profiles = { weekday: "Semaine", weekend: "Week-end", vacation: "Vacances" };
var clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
var formatTime = (v3) => String(Math.floor(v3 / 60)).padStart(2, "0") + ":" + String(v3 % 60).padStart(2, "0");
var minute = (v3) => clock.test(v3) ? Number(v3.slice(0, 2)) * 60 + Number(v3.slice(3)) : NaN;
var valid = (s6, d3) => typeof s6 === "string" && s6.startsWith(d3 + ".") && /^[a-z_]+\.[a-z0-9_]+$/.test(s6);
function fields(rule) {
  const result = [];
  const add = (id, label2, domain = "input_datetime", min = 1, max = 659) => result.push({ id, label: label2, domain, min, max });
  for (const [key, name] of Object.entries(profiles)) {
    const row = rule[key] || {};
    switch (rule.kind) {
      case "bedroom":
        add(row.wake, name + " · Lever");
        add(row.end, name + " · Fin de veilleuse");
        add(row.bed, name + " · Coucher", "input_datetime", 1080, 1439);
        break;
      case "living":
        add(row.start, name + " · Allumage");
        add(row.end, name + " · Extinction du matin");
        break;
      case "day":
        add(row.start, name + " · Allumage", "input_datetime", 1, 719);
        break;
      default:
        throw Error("Type de programme inconnu.");
    }
  }
  if (rule.kind === "day") {
    add(rule.enabled, "Programme", "input_boolean");
    add(rule.vacation_mode, "Mode vacances", "input_boolean");
    add(rule.stop, "Extinction quotidienne", "input_datetime", 1080, 1409);
  } else {
    add(rule.offset, "Décalage solaire", "input_number", 0, 90);
    if (rule.kind === "living") {
      add(rule.morning_enabled, "Matin", "input_boolean");
      add(rule.evening_enabled, "Soir", "input_boolean");
      add(rule.stop, "Extinction du soir", "input_datetime", 1260, 1440);
    } else add(rule.enabled, "Veilleuse", "input_boolean");
  }
  if (new Set(result.map((f4) => f4.id)).size !== result.length || result.some((f4) => !valid(f4.id, f4.domain)))
    throw Error("Assistants horaires manquants, dupliqués ou de domaine incorrect.");
  return result;
}
function validateHours(room) {
  const r6 = room.lighting_hours;
  if (r6 === void 0) return;
  if (!r6 || !["bedroom", "living"].includes(r6.kind) || !valid(r6.dusk, "sensor") || r6.kind === "living" && !valid(r6.accent, "light")) throw Error("Programme de pièce invalide.");
  fields(r6);
}
function validateExtras(s6) {
  if (s6.vacation_entity === void 0 !== (s6.vacation_mode_entity === void 0) || s6.vacation_entity !== void 0 && (!valid(s6.vacation_entity, "input_datetime") || !valid(s6.vacation_mode_entity, "input_boolean")) || s6.enabled_entity !== void 0 && !valid(s6.enabled_entity, "input_boolean"))
    throw Error("Vérifier les assistants de vacances et d’activation.");
  if (s6.enabled_entity && s6.vacation_entity) fields(dayRule(s6));
}
function dayRule(s6) {
  return {
    kind: "day",
    weekday: { start: s6.weekday_entity },
    weekend: { start: s6.weekend_entity },
    vacation: { start: s6.vacation_entity },
    vacation_mode: s6.vacation_mode_entity,
    enabled: s6.enabled_entity,
    stop: s6.off_entity
  };
}
function hourTargets(p4) {
  const targets = [];
  if (!p4.card.hass?.user?.is_admin) return targets;
  for (const room of p4.rooms) {
    const add = (name, rule2, marker) => targets.push({ room, name, rule: rule2, marker });
    for (const m3 of p4.card._markers()) {
      if (m3.room !== room.id || !m3.schedule?.enabled_entity || !m3.schedule.vacation_entity) continue;
      add(m3.name || p4.card._name(m3.entity), dayRule(m3.schedule), m3);
    }
    const rule = room.lighting_hours;
    if (rule?.kind === "living") {
      add("Groupe", rule);
      add(p4.card._name(rule.accent) || "Lampe du soir", rule, { entity: rule.accent });
    } else if (rule?.kind === "bedroom") add("Veilleuse", rule);
  }
  return targets;
}
function read(card, f4) {
  const state = card._state(f4.id), v3 = state?.state;
  if (f4.domain === "input_boolean") return ["on", "off"].includes(v3) ? v3 : null;
  if (f4.domain === "input_number") return /^\d+(?:\.0+)?$/.test(v3) ? String(Number(v3)) : null;
  if (state?.attributes?.has_date || state?.attributes?.has_time === false) return null;
  return typeof v3 === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d(?::00)?$/.test(v3) ? v3.slice(0, 5) : null;
}
function localClock(card) {
  const wall = wallSeconds(/* @__PURE__ */ new Date(), card.hass?.config?.time_zone);
  return { today: Math.floor(wall / 86400) * 86400, now: Math.floor(wall % 86400 / 60) };
}
function solarStart(card, r6, value) {
  const stamp = Date.parse(card._state(r6.dusk)?.state);
  const old = Number(card._state(r6.offset)?.state);
  if (!Number.isFinite(stamp) || !Number.isFinite(old) || value === "") return NaN;
  const seconds = wallSeconds(new Date(stamp), card.hass.config.time_zone) - localClock(card).today;
  return seconds < 0 || seconds >= 86400 ? NaN : Math.floor(seconds / 60) - old + Number(value);
}
var hm = (t6) => Number.isFinite(t6) && t6 >= 0 && t6 < 1440 ? formatTime(t6) : "—";
var summaryValue = (f4, v3) => f4.domain === "input_boolean" ? v3 === "on" ? "Activé" : "En pause" : f4.domain === "input_number" ? "+" + v3 + " min" : v3;
var wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function bounded(promise, limit = 8e3) {
  let timer2;
  try {
    return await Promise.race([promise, new Promise((_2, reject) => {
      timer2 = setTimeout(() => reject(Error("Délai dépassé")), limit);
    })]);
  } finally {
    clearTimeout(timer2);
  }
}
function check(f4, v3) {
  if (f4.domain === "input_boolean") return ["on", "off"].includes(v3);
  if (f4.domain === "input_number") return /^\d{1,2}$/.test(v3) && Number(v3) >= f4.min && Number(v3) <= f4.max;
  const n7 = minute(v3);
  return n7 >= f4.min && n7 <= f4.max || f4.max === 1440 && n7 === 0;
}
function command(f4, value) {
  if (f4.domain === "input_boolean") return [value === "on" ? "turn_on" : "turn_off", {}];
  if (f4.domain === "input_number") return ["set_value", { value: Number(value) }];
  return ["set_datetime", { time: value + ":00" }];
}
var HoursDraft = class {
  profile = "weekday";
  message = "";
  saving = false;
  confirming = false;
  reload = false;
  constructor(p4) {
    this.p = p4;
    this.card = p4.card;
    this.user = p4.card.hass.user.id;
    this.targets = hourTargets(p4);
    const here = this.targets.filter((t6) => t6.room.id === p4.roomId);
    this.select(p4.scope === "light" && here.find((t6) => t6.marker?.entity === p4.lightId) || here[0] || this.targets[0]);
  }
  update() {
    this.card.requestUpdate();
  }
  select(t6) {
    if (!t6 || this.saving) return;
    this.target = t6;
    this.rule = t6.rule;
    this.fields = fields(t6.rule);
    this.original = Object.fromEntries(this.fields.map((f4) => [f4.id, read(this.card, f4)]));
    this.values = { ...this.original };
    this.confirming = this.reload = false;
    this.message = "";
    this.update();
  }
  get active() {
    const c6 = this.card;
    return c6.isConnected && c6._prefs === this.p && this.p.hours === this && c6.hass?.user?.is_admin && c6.hass.user.id === this.user && !c6.editMode;
  }
  get changes() {
    return this.fields.filter((f4) => this.original[f4.id] !== this.values[f4.id]);
  }
  set(id, v3) {
    if (!this.active || this.saving || this.confirming || this.reload || !this.fields.some((f4) => f4.id === id)) return;
    if (id.startsWith("input_number.") && /^\d{1,2}$/.test(v3)) v3 = String(Number(v3));
    this.message = "";
    this.values[id] = v3;
    this.update();
  }
  get extension() {
    const m3 = this.target.marker;
    if (!m3?.schedule) return null;
    const state = this.card._state(m3.entity)?.state;
    const event = scheduledLight({
      schedule: m3.schedule,
      lit: state === "on",
      status: this.card._state(m3.status_entity)?.state,
      getState: (id) => this.card._state(id),
      timeZone: this.card.hass.config.time_zone
    });
    return ["on", "off"].includes(state) ? event : null;
  }
  issue() {
    const r6 = this.rule, v3 = this.values;
    if (!this.active) return "Session modifiée. Rouvrez les horaires.";
    for (const f4 of this.fields) {
      const live = read(this.card, f4);
      if (live === null || this.original[f4.id] === null) return f4.label + " indisponible. Rechargez les valeurs.";
      if (live !== this.original[f4.id]) return "Horaires modifiés sur un autre écran. Rechargez les valeurs.";
      if (!check(f4, v3[f4.id])) return f4.label + " · " + (f4.domain === "input_number" ? "0 à 90 min" : "heure attendue entre " + hm(f4.min) + " et " + hm(f4.max % 1440) + (f4.max === 1440 ? " (minuit)" : ""));
    }
    for (const [key, name] of Object.entries(profiles)) {
      const s6 = r6[key];
      if (s6.end && minute(v3[s6.wake || s6.start]) >= minute(v3[s6.end])) return name + " · la fin doit suivre le début.";
    }
    if (r6.kind === "day" && this.changes.some((f4) => [r6.stop, r6.enabled].includes(f4.id))) {
      const m3 = this.target.marker, ex = this.card._state(m3.schedule.extension_entity)?.state;
      const { today } = localClock(this.card);
      if (!Number.isFinite(today) || !/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(ex))
        return "Date exceptionnelle indisponible.";
      const stamp = Date.parse(ex.replace(" ", "T") + "Z") / 1e3;
      if (stamp >= today && stamp < today + 86400 && stamp === today + minute(this.original[r6.stop]) * 60 + 1800)
        return "Une prolongation est enregistrée pour ce soir. Annulez-la sur la tuile avant de changer la fin ou de suspendre.";
    }
    if (r6.stop && v3[r6.stop] !== this.original[r6.stop]) {
      const { now } = localClock(this.card), old = minute(this.original[r6.stop]) || 1440, next = minute(v3[r6.stop]) || 1440;
      if (now >= next - 1 && now < old || now >= old - 1 && now < next)
        return "Changement trop proche ou au-delà de l’échéance. Réessayez après les deux heures de fin.";
    }
    return "";
  }
  async save() {
    if (this.saving || this.reload || !this.changes.length || this.issue()) return;
    if (!this.confirming) {
      this.confirming = true;
      this.update();
      return;
    }
    const rank = (f4) => f4.domain === "input_boolean" ? this.values[f4.id] === "on" ? 2 : -1 : Number(this.values[f4.id] > this.original[f4.id] && this.isStart(f4.id));
    const writes = this.changes.sort((a3, b3) => rank(a3) - rank(b3));
    this.saving = true;
    this.message = "Enregistrement en cours…";
    this.update();
    let done = 0;
    try {
      for (const f4 of writes) {
        if (this.issue()) throw Error("stale");
        const next = this.values[f4.id], [service, data] = command(f4, next);
        await bounded(this.card.hass.callService(f4.domain, service, data, { entity_id: f4.id }));
        for (let i7 = 0; i7 < 45 && this.active && read(this.card, f4) !== next; i7++) await wait(100);
        if (!this.active || read(this.card, f4) !== next) throw Error("unconfirmed");
        this.original[f4.id] = next;
        done++;
      }
      this.message = "Horaires confirmés par Home Assistant.";
    } catch {
      this.reload = true;
      this.message = done + " / " + writes.length + " confirmés. Enregistrement interrompu. Rechargez avant de réessayer.";
    } finally {
      this.confirming = false;
      this.saving = false;
      this.update();
    }
  }
  isStart(id) {
    return Object.keys(profiles).some((k2) => [this.rule[k2].wake, this.rule[k2].start].includes(id));
  }
};

// src/candidate/home-plan-program-model.js
var REGISTER = "input_select.home_plan_programmes";
var CYCLE = "input_text.home_plan_cycle";
var KEY = "home_plan_programmes";
var HEADER = "Home Plan v1";
var isLamp = (id) => /^light\.[a-z0-9_]+$/.test(id) && id !== "light.all";
var fixed = (n7) => ({ kind: "fixed", n: n7 });
var slot = (a3, b3, enabled, scene) => ({ a: a3, b: b3, enabled, action: scene ? "stars" : "bulb", value: scene || null });
var days = ["weekday", "weekend", "vacation"];
var copy = (o9) => JSON.parse(JSON.stringify(o9));
var check2 = (condition) => {
  if (!condition) throw Error("Registre de programmation invalide.");
};
var cycleIndex = (r6) => r6?.kind === "day" ? 5 : r6?.kind === "bedroom" ? 4 : 3;
var blank = () => ({ profiles: [[], [], []], active: false });
var cache = /* @__PURE__ */ new WeakMap();
function decode(options2) {
  check2(Array.isArray(options2) && options2[0] === HEADER && new Set(options2).size === options2.length);
  const individual = /* @__PURE__ */ new Map(), links = /* @__PURE__ */ new Map(), metadata = [], allowed = /* @__PURE__ */ new Set();
  for (const row of options2.slice(1)) {
    check2(typeof row === "string" && row.length <= 255);
    const [tag, id, ...v3] = row.split("|");
    if (tag === "M") {
      check2(id === String(metadata.length));
      metadata.push(v3.join("|"));
      continue;
    }
    check2(isLamp(id));
    if (tag === "W") {
      allowed.add(id);
      continue;
    }
    if (tag === "A") {
      check2(v3.length === 1 && v3[0]);
      links.set(id, v3[0]);
      continue;
    }
    if (tag === "L") {
      check2(v3.length === 1 && ["0", "1"].includes(v3[0]) && !individual.has(id));
      individual.set(id, { ...blank(), active: v3[0] === "1" });
      continue;
    }
    const [p4, i7, k2, a3, t6, b3, action, value, en] = v3;
    const dest = individual.get(id)?.profiles[p4];
    const edge = (x2, n7) => /^-?\d{1,4}$/.test(n7) && (x2 === "fixed" ? +n7 >= 0 && +n7 < 1440 : ["set", "rise"].includes(x2) && Math.abs(+n7) <= 360);
    check2(tag === "P" && v3.length === 9 && /^[012]$/.test(p4) && dest && i7 === String(dest.length) && dest.length < 24 && edge(k2, a3) && edge(t6, b3) && ["0", "1"].includes(en) && (action === "bulb" && value === "" || action === "stars" && /^scene\.[a-z0-9_]+$/.test(value) || ["temp", "sun"].includes(action) && /^\d{1,5}$/.test(value)));
    dest.push({
      a: { kind: k2, n: +a3 },
      b: { kind: t6, n: +b3 },
      action,
      value: action === "stars" ? value : value === "" ? null : +value,
      enabled: en === "1"
    });
  }
  const meta = metadata.length ? JSON.parse(metadata.join("")) : {};
  return { individual, links, allowed, meta };
}
function register(card) {
  const entity = card._state(REGISTER);
  if (!entity) return null;
  if (!cache.has(entity)) {
    try {
      cache.set(entity, decode(entity.attributes?.options));
    } catch {
      cache.set(entity, null);
    }
  }
  return cache.get(entity);
}
function inherited(rule, read2, id) {
  const origin = blank();
  if (!rule) return origin;
  const time3 = (entity) => fixed(minute(String(read2(entity)).slice(0, 5)));
  const enabled = (entity) => read2(entity) === "on";
  origin.profiles = days.map((key) => {
    if (rule.kind === "day")
      return [slot(time3(rule[key].start), time3(rule.stop), true)];
    const dusk = { kind: "set", n: Number(read2(rule.offset)) };
    if (rule.kind === "bedroom") return [slot(dusk, time3(rule[key].end), true, rule.scene)];
    const list = [slot(time3(rule[key].start), time3(rule[key].end), enabled(rule.morning_enabled))];
    if (rule.accent === id) list.push(slot(dusk, time3(rule.stop), enabled(rule.evening_enabled)));
    return list;
  });
  origin.active = rule.kind === "living" ? origin.profiles.some((list) => list.some((s6) => s6.enabled)) : enabled(rule.enabled);
  return origin;
}
function clock2(card, now = /* @__PURE__ */ new Date()) {
  const cfg = card.hass?.config;
  const seconds = wallSeconds(now, cfg?.time_zone);
  const today = Math.floor(seconds / 86400) * 86400;
  const solar = daylight(cfg, card._state("sun.sun")?.attributes, today);
  let snapshot = [];
  try {
    snapshot = JSON.parse(card._state(CYCLE)?.state?.replace(/^v1:/, ""));
  } catch {
  }
  const day = (offset) => {
    if (!Number.isFinite(today)) return void 0;
    const date = new Date((today + offset * 86400) * 1e3).toISOString().slice(0, 10);
    return Array.isArray(snapshot) && snapshot.find((d3) => Array.isArray(d3) && d3[0] === date);
  };
  const current = day(0), previous = day(-1);
  const sunKey = (n7, key) => Number.isInteger(current?.[n7]) && current[n7] >= 0 ? current[n7] : Number.isFinite(solar?.[key]) ? Math.floor(solar[key] / 60) : null;
  return { today, seconds, current, previous, sun: { rise: sunKey(1, "rise"), set: sunKey(2, "set") } };
}
function catalog(p4) {
  const card = p4.card, hass = card.hass, reg = card._registry || {};
  const data = register(card);
  const { sun: sun2, current } = clock2(card);
  const byArea = /* @__PURE__ */ new Map(), owner = /* @__PURE__ */ new Map(), rooms = [], scenes = [], linkable = [];
  const revisions = [card._state(REGISTER)?.attributes?.options, current];
  const read2 = (id) => {
    const state = card._state(id)?.state;
    revisions.push([id, state]);
    return state;
  };
  const addRoom = (id, name, area_id) => {
    const r6 = { id, name, area_id, lights: [] };
    rooms.push(r6);
    if (area_id) byArea.set(area_id, r6);
    return r6;
  };
  for (const r6 of p4.rooms) {
    const room = addRoom(r6.id, r6.name || r6.id, r6.area_id);
    for (const id of [...card._lights(r6), ...card._markers().filter((m3) => m3.room === r6.id).map((m3) => m3.entity)])
      if (isLamp(id)) owner.set(id, room);
  }
  for (const area of Object.values(reg.areas || {})) {
    if (!byArea.has(area.area_id)) addRoom("area-" + area.area_id, area.name, area.area_id);
  }
  const areaFor = (id) => {
    const row = reg.entities?.[id] || hass.entities?.[id] || {};
    return row.area_id || reg.devices?.[row.device_id]?.area_id || hass.devices?.[row.device_id]?.area_id;
  };
  const ids = /* @__PURE__ */ new Set([...owner.keys(), ...Object.keys(hass.states || {}).filter(isLamp)]);
  for (const id of Object.keys(hass.states || {})) {
    if (!/^scene\.[a-z0-9_]+$/.test(id) || id === "scene.all") continue;
    if (data?.meta.scenes && !data.meta.scenes.includes(id)) continue;
    const area_id = areaFor(id);
    if (area_id && hass.states[id].state !== "unavailable") scenes.push({ id, name: card._name(id), area_id });
  }
  for (const id of ids) {
    const item = reg.entities?.[id], state = card._state(id), a3 = state?.attributes || {};
    if (!state || Array.isArray(a3.entity_id) || Array.isArray(a3.group_entities) || item?.disabled_by || item?.entity_category || item?.platform === "group" || item?.hidden_by && !owner.has(id)) continue;
    const area_id = areaFor(id) || owner.get(id)?.area_id;
    const ref = data?.links.get(id);
    const room = byArea.get(area_id) || owner.get(id) || byArea.get(ref) || rooms.find((r6) => r6.id === ref);
    const rule = data?.meta.rules?.[id], custom = data?.individual.get(id);
    const origin = inherited(rule, read2, id);
    const modes2 = a3.supported_color_modes || [];
    const cap = modes2.includes("color_temp") ? "temp" : modes2.some((m3) => !["onoff", "unknown"].includes(m3)) ? "dim" : "simple";
    const blocked = a3.assumed_state ? "État supposé. Activation suspendue en attente d’un retour fiable." : data?.allowed.size && !data.allowed.has(id) ? "Lumière à autoriser dans le moteur Home Assistant." : rule?.kind === "day" && String(read2(rule.extension)).slice(0, 10) === current?.[0] ? "Prolongation datée en cours. Vérifiez la tuile avant de changer de programme." : "";
    const note2 = blocked || (custom ? "Programme individuel · indépendant des réglages communs." : rule?.kind === "bedroom" ? "Scène de nuit liée à deux lampes. Présence, retour et coucher gérés par la règle commune." : data?.meta.bedroom?.includes(id) ? "Extinction commune en cas d’absence. Un programme individuel remplace cette règle." : rule?.kind === "living" ? "Ambiance commune avec arrêt du soir et coupure à minuit. Une personnalisation remplace ces arrêts pour cette lampe." : rule?.kind === "day" ? "Programme saisonnier avec prolongation. Le bouton +30 min reste lié à la fin habituelle." : "");
    const light = {
      id,
      name: card._name(id) || id,
      icon: a3.icon || "mdi:lightbulb-outline",
      roomId: room?.id,
      area_id,
      state: state.state,
      cap,
      minK: a3.min_color_temp_kelvin || 2e3,
      maxK: a3.max_color_temp_kelvin || 6500,
      note: note2,
      blocked,
      pair: rule?.pair,
      season: rule?.kind === "day",
      origin,
      custom: !!custom,
      ...copy(custom || origin)
    };
    if (room) room.lights.push(light);
    else linkable.push(light);
  }
  return {
    rooms,
    scenes,
    linkable,
    sun: sun2,
    now: localClock(card).now,
    stamp: JSON.stringify(revisions),
    error: !data ? "Registre indisponible. Rechargez les horaires." : !current ? "Calendrier du jour indisponible. Réessayez dans une minute." : ""
  };
}
function encode(old, changes, rooms) {
  const touched = new Set(changes.map((l4) => l4.id));
  const options2 = old.filter((row) => !["P", "L", "A"].includes(row.split("|")[0]) || !touched.has(row.split("|")[1]));
  for (const l4 of changes) {
    if (!l4.custom) continue;
    if (!l4.area_id) {
      const room = rooms.find((r6) => r6.id === l4.roomId);
      options2.push(["A", l4.id, room?.area_id || l4.roomId].join("|"));
    }
    options2.push(["L", l4.id, +l4.active].join("|"));
    l4.profiles.forEach((list, p4) => list.forEach((s6, i7) => {
      options2.push(["P", l4.id, p4, i7, s6.a.kind, s6.a.n, s6.b.kind, s6.b.n, s6.action, s6.value, +s6.enabled].join("|"));
    }));
  }
  decode(options2);
  return options2;
}
async function persist(h5) {
  const { card } = h5;
  const live = async () => {
    const items = await bounded(card.hass.callWS({ type: "input_select/list" }), 4e3);
    return items.find((item) => item.id === KEY);
  };
  const same = (x2, y3) => JSON.stringify(x2) === JSON.stringify(y3);
  const original = card._state(REGISTER)?.attributes?.options;
  const record2 = await live();
  check2(typeof record2?.name === "string" && record2.name.trim() && same(original, record2.options) && h5.active && h5.saving && !h5.issue());
  const options2 = encode(original, h5.changes, h5.rooms);
  const fields3 = { name: record2.name };
  if (record2.icon) fields3.icon = record2.icon;
  if (record2.initial != null) {
    check2(options2.includes(record2.initial));
    fields3.initial = record2.initial;
  }
  await bounded(card.hass.callWS({ type: "input_select/update", input_select_id: KEY, ...fields3, options: options2 }), 5500);
  for (let n7 = 0; n7 < 36 && h5.active && !same(card._state(REGISTER)?.attributes?.options, options2); n7++)
    await new Promise((resolve) => setTimeout(resolve, 100));
  check2(h5.active && same(card._state(REGISTER)?.attributes?.options, options2) && same((await live())?.options, options2));
}
function hasOverride(card, id) {
  return !!register(card)?.individual.has(id);
}
function extraPrograms(card, room) {
  const data = register(card);
  if (!data) return [];
  return [...data.individual.keys()].filter((id) => {
    const entity = card._registry?.entities?.[id] || card.hass?.entities?.[id];
    if (entity?.disabled_by || entity?.hidden_by || room.excluded_entities?.includes(id) || card._lightMarkers.get(id)?.hidden || !card._state(id)) return false;
    const area = entity?.area_id || card._registry?.devices?.[entity?.device_id]?.area_id || card.hass?.devices?.[entity?.device_id]?.area_id || data.links.get(id);
    return !!area && (area === room.area_id || area === room.id);
  });
}
function programEvent(card, id, lit, now, schedule2) {
  const data = register(card), value = data?.individual.get(id);
  if (!value) return void 0;
  if (!value.active) return null;
  const { today, seconds, current, previous } = clock2(card, now);
  const rule = data.meta.rules?.[id], key = data.meta.bedroom?.includes(id) ? 4 : cycleIndex(rule);
  if (!current || !Number.isInteger(current[key]) || current[key] < 0) return { title: "Profil indisponible" };
  const periods = [], next = [];
  const read2 = (key2) => card._state(key2)?.state;
  const base = rule?.kind === "day" ? minute(String(read2(rule.stop)).slice(0, 5)) : NaN;
  const baseTime = Number.isFinite(base) ? String(Math.floor(base / 60)).padStart(2, "0") + " h " + String(base % 60).padStart(2, "0") : "";
  const after = new Date((today + (base + 30) * 60) * 1e3);
  const exception = rule?.kind === "day" ? read2(rule.extension) : "";
  const defer = Number.isFinite(base) && exception === after.toISOString().slice(0, 19).replace("T", " ");
  let canExtend = false, extended = false;
  const at = (e6, d3) => e6.kind === "fixed" ? e6.n : d3?.[e6.kind === "rise" ? 1 : 2] >= 0 ? d3[e6.kind === "rise" ? 1 : 2] + e6.n : NaN;
  for (const [delta, d3] of [[-1, previous], [0, current]]) {
    for (const s6 of value.profiles[d3?.[key]] || []) {
      if (!s6.enabled) continue;
      let a3 = at(s6.a, d3), b3 = at(s6.b, d3);
      if (!(a3 >= 0 && a3 < 1440 && b3 >= 0 && b3 < 1440 && a3 !== b3)) continue;
      if (b3 < a3) b3 = 1440 + at(s6.b, delta === -1 ? current : d3);
      if (!Number.isFinite(b3)) continue;
      const from = (a3 + delta * 1440) * 60;
      let to = (b3 + delta * 1440) * 60;
      if (to === base * 60) {
        if (defer) to += 1800;
        if (schedule2?.script_entity && lit !== null && read2(rule.enabled) === "on" && seconds - today < to) {
          extended = defer;
          const regularStart = minute(String(read2(rule[days[current[key]]].start)).slice(0, 5));
          canExtend = !defer && lit && read2(schedule2.script_entity) === "off" && base <= 1409 && base >= 1080 && seconds - today >= Math.max(from, regularStart * 60) && /^\d{4}-\d\d-\d\d /.test(exception);
        }
      }
      if (to <= 0) continue;
      periods.push({ from: Math.max(0, from), to });
      if (lit !== null && (lit ? to : from) > seconds - today) next.push(lit ? to : from);
    }
  }
  periods.sort((a3, b3) => a3.from - b3.from);
  if (!periods.length) return { title: "Aucune plage aujourd’hui" };
  const timeline2 = { today, cursor: seconds - today, periods, forecast: true };
  if (!next.length) return { title: "Plages prévues", timeline: timeline2, extended, baseTime };
  const stamp = Math.min(...next);
  const minutes = Math.ceil((stamp - timeline2.cursor) / 60);
  const targetTime = String(Math.floor(stamp / 3600) % 24).padStart(2, "0") + " h " + String(Math.floor(stamp / 60) % 60).padStart(2, "0");
  return {
    timeline: timeline2,
    extended,
    baseTime,
    canExtend: canExtend && !periods.some((p4) => p4.from >= base * 60 && p4.from < (base + 30) * 60),
    title: (lit ? "Fin prévue" : "Début prévu") + (stamp >= 86400 ? " demain" : "") + " à " + targetTime,
    targetTime,
    countdown: "Dans " + (minutes < 60 ? minutes + " min" : Math.floor(minutes / 60) + " h " + String(minutes % 60).padStart(2, "0"))
  };
}

// src/candidate/home-plan-compact-room.js
var sectionLabels = Object.freeze({
  lights: "Éclairages",
  covers: "Volets et écrans",
  openings: "Ouvertures",
  favorites: "Accès rapides",
  media: "Multimédia",
  climate: "Chauffage"
});
function sectionOrder(preferences = []) {
  const keys2 = Array.isArray(preferences) ? preferences : [];
  return [.../* @__PURE__ */ new Set([...keys2, ...Object.keys(sectionLabels)])].filter((key) => typeof key === "string" && Object.hasOwn(sectionLabels, key));
}
var glyphs = {
  layers: w`<path d="M2 7.5 12 2l10 5.5L12 13zM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5"/>`,
  thermo: w`<path d="M9 13.2V5a3 3 0 0 1 6 0v8.2a5 5 0 1 1-6 0ZM12 9v8"/><circle cx="12" cy="17" r="1" fill="currentColor"/>`,
  bulb: w`<path d="M8.5 16v-1.6C8.5 12.6 5 12 5 8.5a7 7 0 0 1 14 0c0 3.5-3.5 4.1-3.5 5.9V16ZM9 19h6m-5 3h4"/>`,
  clock: w`<circle cx="12" cy="12" r="9"/><path d="M12 6.7V12l3.5 2"/>`,
  warn: w`<path d="M10.2 4.5a2.1 2.1 0 0 1 3.6 0l8 13.5a2 2 0 0 1-1.8 3H4a2 2 0 0 1-1.8-3zM12 10v4m0 3v.1"/>`,
  shadeIcon: w`<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 7h18M3 11h18M12 11v10"/>`,
  door: w`<path d="M3 21h18M5 21V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17M15 12.5h.2"/>`,
  photoIcon: w`<path d="M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>`,
  planIcon: w`<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 13h7V3m-1 10v3m5-7h7m-6 6h6"/>`,
  full: w`<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>`,
  close: w`<path d="m6 6 12 12M18 6 6 18"/>`,
  pine: w`<path d="M12 2 6.7 8.5h2.7l-4.8 5.3h3.2L3.5 19H20.5l-4.3-5.2h3.2l-4.8-5.3h2.7ZM12 19v3"/>`,
  desk: w`<path d="M3 11a9 8 0 0 1 18 0c-1.5 2-4.5 2-6 0a4 4 0 0 1-6 0c-1.5 2-4.5 2-6 0ZM11 13v2c0 3-2 4-4 6h10c-2-2-4-3-4-6v-2"/>`,
  lamp: w`<path d="M7 3h10l4 11H3l4-11Zm5 11v7m-4 0h8M17 14v4"/>`,
  projector: w`<rect x="2" y="3" width="20" height="3" rx="1"/><path d="M4 6v11h16V6M12 17v4m-2 0h4"/>`,
  up: w`<path d="m6 15 6-6 6 6"/>`,
  down: w`<path d="m6 9 6 6 6-6"/>`,
  stop: w`<rect x="5" y="5" width="14" height="14" rx="2.5"/>`,
  power: w`<path d="M12 2v10M6.5 5a9 9 0 1 0 11 0"/>`,
  plus: w`<path d="M12 5v14M5 12h14"/>`,
  resetIcon: w`<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>`,
  back: w`<path d="M20 12H4m7-7-7 7 7 7"/>`
};
var icon = (name) => b2`<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true">${glyphs[name]}</svg>`;
var usable = (state) => !!state && !["unknown", "unavailable"].includes(state.state);
var available = (card, id) => usable(card._state(id)) && !card._busy.has(id);
var primary = (card, room, kind) => card._roomGroupEntity(room, kind);
function lightState(card, room, id, marker, now, forecastOnly) {
  const state = card._state(id);
  const name = marker?.name || card._name(id), schedule2 = marker?.schedule;
  const timeZone = card.hass?.config?.time_zone;
  const known4 = !forecastOnly && ["on", "off"].includes(state?.state), program = room.light_programs?.[id];
  const lit = known4 ? state.state === "on" : null;
  const deadline = lit && marker?.off_deadline_entity && card._state(marker.off_deadline_entity);
  const override = programEvent(card, id, lit, now, schedule2);
  const event = override !== void 0 ? override : schedule2 ? scheduledLight({
    lit,
    schedule: schedule2,
    status: known4 ? card._state(marker.status_entity)?.state : void 0,
    getState: (key) => card._state(key),
    timeZone,
    now
  }) : marker?.off_deadline_entity ? offDeadline(deadline, timeZone, now) : program ? lightProgram(card._state(program)?.state, lit, timeZone, now) : null;
  const custom = marker?.icon || state?.attributes?.icon;
  const symbol = custom === "mdi:pine-tree" ? icon("pine") : custom === "mdi:desk-lamp" ? icon("desk") : custom === "mdi:lamp" || !custom ? icon("lamp") : card._entityIcon(id, custom);
  const mode = event?.timeline ? card._timelineMode(room, id, override ? { ...marker, individual: true } : marker) : "desactive";
  const status = override !== void 0 ? !event ? "Programme en pause" : "" : schedule2 && !event && known4 ? "Programme désactivé" : card._lightMarkers.get(id)?.status;
  return { id, lit, name, event, symbol, schedule: schedule2, known: known4, mode, status, forecastOnly };
}
function summary(card, room, lights, shutters, openings) {
  if (!lights.length && !shutters.length && !openings.length) return A;
  const lit = lights.filter((l4) => l4.lit).length, unavailable3 = lights.filter((l4) => !l4.known).length;
  const events = lights.filter((l4) => l4.known && l4.event && (!l4.event.timeline?.forecast || l4.event.targetTime));
  const event = events.find((l4) => l4.event.failed)?.event || events.find((l4) => l4.schedule && l4.lit)?.event || events.find((l4) => l4.lit)?.event || events[0]?.event;
  const details = (kind) => {
    const id = primary(card, room, kind) || kind === "openings" && openings.length === 1 && openings[0];
    if (id) return card._more(id);
    const target = card.renderRoot.querySelector(`[data-room-group="${kind}"]`);
    target?.scrollIntoView({ block: "nearest" });
  };
  const contact2 = openings.length === 1 ? card._state(openings[0]) : null;
  const opened = openings.filter((id) => card._state(id)?.state === "on").length;
  const door = contact2?.attributes?.device_class === "door";
  const unavailableCount = (ids) => ids.filter((id) => !usable(card._state(id))).length;
  const tally = (ids, amount, noun) => {
    const missing = unavailableCount(ids);
    return b2`${amount}/${ids.length} ${noun}${missing ? b2`<span class="missing-count"> · ${missing} indispo.</span>` : A}`;
  };
  const openCount = shutters.filter((id) => usable(card._state(id)) && (card._coverValue(id) > 0 || card._coverValue(id) === null && ["opening", "open", "closing"].includes(card._state(id)?.state))).length;
  return b2`<div class="summary" role="group" aria-label="Synthèse de la pièce">
    ${!lights.length ? A : b2`<button data-room-summary="lights" class="s-stat" @click=${() => details("lights")}>
      ${icon("bulb")}
      <b>${lit}/${lights.length} allumées${unavailable3 ? b2`<span class="fault"> · ${unavailable3} indisponible${unavailable3 > 1 ? "s" : ""}</span><span class="narrow-fault" aria-hidden="true"> · ${unavailable3} indispo.</span>` : A}</b>
      ${event ? b2`<span class=${"inline schedule" + (event.failed ? " failed" : "")}>${icon(event.failed ? "warn" : "clock")}${event.title}</span>` : b2`<span>Lumières</span>`}
    </button>`}
    ${!shutters.length ? A : b2`<button data-room-summary="covers" class="s-stat" @click=${() => details("covers")}>
      ${icon("shadeIcon")}<span>${shutters.length === 1 ? "Volet" : "Volets"}</span>
      <b>${shutters.length === 1 ? usable(card._state(shutters[0])) ? card._coverLabel(shutters[0]) : "Indisponible" : tally(shutters, openCount, "ouverts")}</b>
    </button>`}
    ${!openings.length ? A : b2`<button data-room-summary="openings" class="s-stat" @click=${() => details("openings")}>
      ${icon("door")}<span>${door ? "Porte" : openings.length === 1 ? "Fenêtre" : "Ouvertures"}</span>
      <b>${openings.length === 1 ? !usable(contact2) ? "Indisponible" : opened ? "Ouverte" : "Fermée" : tally(openings, opened, "ouvertes")}</b>
    </button>`}
  </div>`;
}
function view(card, room, photo, illustration) {
  const kind = card._roomView;
  const furnished = !!(room.scene_url || room.scene);
  const is3d = furnished && kind === "3d";
  const img = kind === "photos" ? photo : illustration;
  const plan = !is3d && (kind === "2d" || !img);
  const gallery = kind === "photos" && room.photos?.length > 1;
  const slide = (offset) => {
    const i7 = card._photos[room.id] || 0, n7 = room.photos.length;
    card._photos = { ...card._photos, [room.id]: (i7 + offset + n7) % n7 };
  };
  const content = (mode) => plan ? b2`<div class="plan">${card._roomPlan(room, mode)}</div>` : b2`<div class="photo"><img alt=${"Photo de " + room.name} src=${img}></div>`;
  const show = (e6) => e6.currentTarget.closest(".visual").querySelector("dialog").showModal();
  const selector = b2`<div class="view-switch" role="group" aria-label="Vue de la pièce">
    ${furnished ? b2`<button aria-pressed=${is3d} data-room-view="3d" @click=${() => card._roomView = "3d"}>
      <ha-icon icon="mdi:cube-outline" aria-hidden="true"></ha-icon>3D</button>` : A}
    ${illustration ? b2`<button aria-pressed=${!plan && !is3d && kind !== "photos"} data-room-view="illustration"
      @click=${() => card._roomView = "illustration"}>${icon("photoIcon")}Photo</button>` : A}
    <button aria-pressed=${plan} data-room-view="2d" @click=${() => card._roomView = "2d"}>${icon("planIcon")}Plan 2D</button>
    ${photo && (photo !== illustration || room.photos?.length > 1) ? b2`<button
      aria-pressed=${kind === "photos"} data-room-view="photos" @click=${() => card._roomView = "photos"}>Galerie</button>` : A}
  </div>`;
  const flat = () => b2`<div class="visual">
    ${content()}
    <div class="view-buttons">
      ${furnished ? A : selector}
      <button class="expand" aria-label="Agrandir le visuel" @click=${show}>${icon("full")}</button>
    </div>
    ${gallery ? b2`<div class="gallery">
      <button aria-label="Photo précédente" @click=${() => slide(-1)}>‹</button>
      <span>${(card._photos[room.id] || 0) + 1} / ${room.photos.length}</span>
      <button aria-label="Photo suivante" @click=${() => slide(1)}>›</button>
    </div>` : A}
    <dialog aria-label=${"Agrandissement de " + room.name} @keydown=${(e6) => e6.stopPropagation()}
      @click=${(e6) => {
    if (e6.target === e6.currentTarget) e6.currentTarget.close();
  }}>
      ${content("expanded")}
      <button class="expand" aria-label="Refermer le visuel" @click=${(e6) => e6.currentTarget.closest("dialog").close()}>${icon("close")}</button>
    </dialog>
  </div>`;
  if (!furnished) return flat();
  return b2`<div class="scene-column">
    ${selector}
    ${(is3d || plan) && card._roomScene ? b2`<home-plan-room-scene
      .scene=${card._roomScene} .signals=${card._sceneSignals(room)}
      .environment=${card._sceneEnvironment(room)} .mode=${is3d ? "3d" : "2d"}
      .activeKey=${card._activeHotspot}
      @room-equipment-selected=${(e6) => {
    card._activeHotspot = e6.detail.key;
  }}>
    </home-plan-room-scene>` : is3d ? b2`<div class="scene-loading" role="status">
      ${card._sceneError || "Préparation de la pièce…"}
      ${card._sceneError ? b2`<button class="pill" @click=${() => card._roomView = "2d"}>Afficher le plan 2D</button>` : A}
    </div>` : flat()}
    ${card._roomScene ? b2`${card._sceneControl(room, (id) => motor(card, id, false))}${card._sceneEquipment(room)}` : A}
  </div>`;
}
function scheduleControl(card, light) {
  const { event, schedule: schedule2 } = light;
  if (!light.known || !event || !(event.canExtend || event.extended)) return A;
  const operation = event.extended ? "cancel" : "extend";
  const id = schedule2.script_entity;
  return b2`<button class="pill" data-schedule-operation=${operation}
    aria-label=${event.extended ? "Annuler la prolongation et revenir à " + event.baseTime : "Prolonger de 30 minutes ce soir"}
    ?disabled=${!available(card, id) || card._state(id)?.state !== "off"}
    @click=${() => card._send(id, "script.turn_on", { variables: { operation } })}>
    ${icon(event.extended ? "resetIcon" : "plus")}${event.extended ? "Annuler" : "30 min"}
  </button>`;
}
function timer(card, light) {
  const { id, event, lit } = light;
  if (!event) return A;
  const retry = lit && /^Extinction /i.test(event.title) ? "light.turn_off" : !lit && /^Allumage /i.test(event.title) ? "light.turn_on" : null;
  if (event.failed || event.pending) return b2`<div class="failed-alert" role="status">
    <span class="inline">${icon(event.failed ? "warn" : "clock")}${event.title}</span>
    ${event.failed && retry ? b2`<button class="pill" ?disabled=${!available(card, id)}
      @click=${() => card._send(id, retry)}>${icon("resetIcon")}Réessayer</button>` : A}
  </div>`;
  if (event.timeline) return timeline(card, light, scheduleControl(card, light), icon("clock"));
  return b2`<div class="timer">
    <div class="legend"><span class="inline">${icon("clock")}${event.title}</span><strong>${event.countdown}</strong></div>
    ${event.countdown && Number.isFinite(event.progress) ? b2`<div class="track" role="progressbar" aria-label="Temps restant"
      aria-valuenow=${Math.round(event.progress)} aria-valuetext=${event.countdown}>
      <span class="fill" style=${"width:" + event.progress + "%"}></span>
    </div>` : A}
  </div>`;
}
function lightTile(card, light) {
  const { id, known: known4, lit, event, name, symbol, status, mode, schedule: schedule2 } = light;
  const short = !!event?.timeline && mode !== "detaille";
  const wide = event && (schedule2 || !short);
  const target = short && event.targetTime ? event.targetTime.replace(" h ", ":") : "";
  const verb = /^(Allumage|Début) /i.test(event?.title) ? "Dès " : /^(Extinction|Fin) /i.test(event?.title) ? "Fin " : "";
  const hint = short ? [event.title, event.countdown].filter(Boolean).join(" · ") : "";
  const labels2 = event?.failed && event.targetTime ? `${lit ? "Allumé" : "Éteint"} · ${/^Extinction /i.test(event.title) ? "arrêt" : "allumage"} prévu à ${event.targetTime}` : known4 ? lit ? "Allumé" : "Éteint" : light.forecastOnly ? "État incertain" : "Indisponible";
  const info = b2`<button class="device light-info" data-light-info=${id}
     title=${"Détails de " + name + (hint ? " · " + hint : "")}
     aria-label=${short ? [name, labels2, hint].join(" · ") : A}
     @click=${() => card._more(id)}>
    <span class=${"well" + (wide ? " pine" : "")}>${symbol}</span>
    <span class="device-title"><b>${name}</b>
      <span class="state">${known4 ? A : icon("warn")}${labels2}
        ${target ? b2`<span class="until">· <span>${verb}</span>${target}${/demain/i.test(event.title) ? " (+1 j)" : ""}</span>` : A}
      </span>
      ${status && !event ? b2`<span class="state">${status}</span>` : A}
    </span>
  </button>`;
  const toggle3 = known4 ? b2`<button class="switch" role="switch" data-light=${id}
    aria-label=${name} aria-checked=${lit} ?disabled=${card._busy.has(id)}
    @click=${() => card._send(id, lit ? "light.turn_off" : "light.turn_on")}></button>` : A;
  const style = (!known4 ? "warn" : event?.failed ? "lit failed" : lit ? "lit" : "") + (short ? " brief" : "");
  const rail = short && mode !== "desactive" ? timeRail(card, light) : A;
  if (!wide) return b2`<article class=${"tile compact device " + style} data-timeline-mode=${mode}>${info}${toggle3}${rail}</article>`;
  const action = known4 && mode !== "detaille" ? scheduleControl(card, light) : A;
  return b2`<article class=${"tile scheduled " + style} data-timeline-mode=${mode}>
    <div class="line">${info}<div class="quick">${action}${toggle3}</div></div>
    ${!short && (known4 || event.timeline) ? timer(card, light) : rail}
  </article>`;
}
function lightControls(card, room, lights) {
  if (!lights.length) return A;
  const ids = lights.filter((l4) => !l4.extra && l4.known && available(card, l4.id)).map((l4) => l4.id);
  const group = primary(card, room, "lights");
  const groupOffline = room.light_group && !usable(card._state(room.light_group));
  const watch = lights.some((l4) => l4.event?.timeline || l4.event?.countdown && !l4.schedule);
  return b2`<section data-room-group="lights" aria-label="Éclairages" ${watch ? n6(timelineClock) : A}>
    <div class="line"><h3>Éclairages</h3>
      ${lights.length > 1 ? b2`<div class="group" data-group="light">
        ${[["turn_on", "Tout allumer", "bulb"], ["turn_off", "Tout éteindre", "power"]].map(([action, label2, symbol]) => b2`<button
          class="pill" ?disabled=${!ids.length || card._busy.has(group)}
          @click=${() => card._groupAction(ids, group, action)}>${icon(symbol)}${label2}</button>`)}
      </div>` : A}
    </div>
    ${groupOffline ? b2`<div class="inline group-fault" role="status">${icon("warn")}Groupe indisponible</div>` : A}
    <div class="lights" data-density=${lights.length >= 5 ? "dense" : "normal"}>${c4(lights, (l4) => l4.id, (l4) => lightTile(card, l4))}</div>
  </section>`;
}
function positionFeedback(element, position, limit) {
  const output = element.parentElement.querySelector("output");
  element.style.setProperty("--pc", Math.max(0, Math.min(100, position / limit * 100)) + "%");
  output.value = position + " %";
}
function motor(card, id, single) {
  const state = card._state(id), features = state?.attributes?.supported_features || 0;
  const policy = card._policy(id), screen = policy.kind === "screen", limit = policy.max_position || 100;
  const position = card._coverValue(id);
  const known4 = usable(state), active = known4 && !card.editMode && !card._busy.has(id);
  const value = known4 && position !== null ? Math.min(position, limit) : 0;
  const label2 = screen ? card._name(id) : single ? "Volet" : card._name(id);
  const moving = ["opening", "closing"].includes(state?.state);
  const feature = (action) => action === "stop_cover" ? 8 : policy.invert_position || action === "open_cover" && limit < 100 ? 4 : action === "open_cover" ? 1 : 2;
  const up = screen ? "close_cover" : "open_cover", down = screen ? "open_cover" : "close_cover";
  const actions2 = [[up, screen ? "Rentrer" : "Ouvrir", "up"], ["stop_cover", "Arrêter", "stop"], [down, screen ? "Déployer" : "Fermer", "down"]];
  const atLimit = (action) => !moving && position !== null && (action === "close_cover" && position === 0 || action === "open_cover" && position >= limit);
  return b2`<div class=${"motor" + (screen ? " projector" : "") + (known4 ? "" : " offline")} data-entity=${id}>
    <div class="line"><button class="device" title=${"Détails de " + card._name(id)} @click=${() => card._more(id)}>
      <span class="well">${icon(screen ? "projector" : "shadeIcon")}</span>
      <span class="device-title"><b>${label2}</b>
        <span class="state">${known4 ? card._coverLabel(id) : b2`${icon("warn")}Indisponible`}${limit < 100 ? " · max. " + limit + " %" : ""}</span>
      </span>
    </button>
    <div class="stepper">${actions2.map(([action, text3, glyph2]) => b2`<button
      class=${glyph2 + (moving ? " running" : "")} data-cover-action=${action}
      aria-label=${text3 + " · " + label2} title=${text3}
      ?disabled=${!active || !(features & feature(action)) || atLimit(action)}
      @click=${() => available(card, id) && card._send(id, "cover." + action)}>${icon(glyph2)}</button>`)}
    </div></div>
    <div class="slider"><input type="range" min="0" max=${limit} step="1" .value=${String(value)}
      aria-label=${(screen ? "Déploiement de " : "Ouverture de ") + label2} style=${"--pc:" + value / limit * 100 + "%"}
      ?disabled=${!active || position === null || !(features & 4)}
      @input=${(e6) => positionFeedback(e6.target, Number(e6.target.value), limit)}
      @change=${(e6) => {
    const target = Number(e6.target.value);
    e6.target.value = String(value);
    positionFeedback(e6.target, value, limit);
    if (available(card, id)) card._send(id, "cover.set_cover_position", { position: target });
  }}>
      <output .value=${known4 && position !== null ? position + " %" : "—"}></output>
    </div>
  </div>`;
}
function coverControls(card, room, shutters, screens) {
  if (!shutters.length && !screens.length) return A;
  const title2 = [
    shutters.length > 1 ? "Volets" : shutters.length ? "Volet" : "",
    screens.length > 1 ? "écrans" : screens.length ? "écran" : ""
  ].filter(Boolean).join(" et ");
  const grouped = shutters.length > 1;
  const group = grouped ? primary(card, room, "covers") : null;
  const offline = shutters.filter((id) => !usable(card._state(id))).length;
  const targets = (bit) => card.editMode || card._busy.has(group) ? [] : shutters.filter((id) => available(card, id) && card._state(id).attributes?.supported_features & bit);
  const commands2 = [
    ["open_cover", 1, "Tout ouvrir", "up"],
    ["stop_cover", 8, "Tout arrêter", "stop"],
    ["close_cover", 2, "Tout fermer", "down"]
  ];
  return b2`<section class="shades" data-room-group="covers" aria-label=${title2}>
    <div class="line"><h3>${title2.charAt(0).toUpperCase() + title2.slice(1)}</h3>
      ${grouped && offline ? b2`<span class="shutter-alert inline">${icon("warn")}${offline} indisponible${offline > 1 ? "s" : ""}</span>` : A}
    </div>
    ${grouped ? b2`<div class="shutter-group" data-group="cover" role="group" aria-label="Commandes groupées des volets">
      ${commands2.map(([action, bit, label2, symbol]) => b2`<button class=${"pill " + symbol}
        ?disabled=${!targets(bit).length} @click=${() => card._groupAction(targets(bit), group, action)}>
        ${icon(symbol)}${label2}</button>`)}
      ${[25, 50, 75].map((position) => b2`<button data-cover-preset=${position}
        aria-label=${"Ouvrir à " + position + " %"} title=${"Ouvrir à " + position + " %"}
        aria-pressed=${shutters.every((id) => usable(card._state(id)) && card._coverValue(id) === position)}
        ?disabled=${!targets(4).length}
        @click=${() => card._groupAction(targets(4), group, "set_cover_position", { position })}>${position} %</button>`)}
    </div>` : A}
    <div class="motions">${c4([...shutters, ...screens], (id) => id, (id) => motor(card, id, shutters.length === 1))}</div>
  </section>`;
}
function equipment(card, room, lights) {
  const settings = new Set(lights.flatMap((l4) => l4.schedule ? [l4.schedule.weekday_entity, l4.schedule.weekend_entity, l4.schedule.off_entity] : []));
  return b2`<details class="equipment">
    <summary>Équipements et réglages</summary>
    ${settings.size ? b2`<div class="settings">
      ${Array.from(settings, (id) => b2`<button @click=${() => card._more(id)}>
        <span>${card._name(id)}</span><b>${card._state(id)?.state?.slice(0, 5) || "—"}</b>
      </button>`)}
    </div>` : A}
    ${card._equipmentGroups(room)}
  </details>`;
}
function commands(card, room, lights, shutters, screens, openings) {
  const extras = compactDevices(card, room, openings);
  const sections = {
    lights: lightControls(card, room, lights),
    covers: coverControls(card, room, shutters, screens),
    ...extras
  };
  if (!room.section_order?.length) {
    const keys2 = Object.keys(extras);
    return b2`${sections.lights}${sections.covers}
      ${keys2.length ? b2`<div class="room-extras">${c4(keys2, (key) => key, (key) => extras[key])}</div>` : A}`;
  }
  const visible = sectionOrder(room.section_order).filter((key) => sections[key] && sections[key] !== A);
  return c4(visible, (key) => room.id + "/" + key, (key) => extras[key] ? b2`<div class="room-extras">${sections[key]}</div>` : sections[key]);
}
var visiblePrograms = /* @__PURE__ */ new WeakMap();
function roomLights(card, room, markers) {
  const ids = card._lights(room), group = room.light_group;
  if (group) {
    const source2 = card._state(group), last2 = visiblePrograms.get(card);
    if (!usable(source2) && ids.length === 1 && ids[0] === group && last2?.config === card._config && last2.room === room.id && last2.user === card.hass?.user?.id) {
      const previous = last2.ids.filter((id) => !card._lightMarkers.get(id)?.hidden);
      if (previous.length) return { ids: previous, forecastOnly: true };
    }
    if (source2?.attributes?.entity_id?.length) {
      const programmed = ids.filter((id) => room.light_programs?.[id] || markers.get(id)?.schedule || hasOverride(card, id));
      visiblePrograms.set(card, { config: card._config, room: room.id, user: card.hass?.user?.id, ids: programmed });
    }
  }
  return { ids, forecastOnly: false };
}
function compactRoom(card, room, { illustration, photo }) {
  const markers = new Map(card._markers().filter((m3) => m3.room === room.id && !m3.notification_only).map((m3) => [m3.entity, m3]));
  const current = roomLights(card, room, markers);
  const ids = new Set(current.ids);
  const extra = extraPrograms(card, room);
  const ordered = [.../* @__PURE__ */ new Set([...markers.keys(), ...ids, ...extra])].filter((id) => ids.has(id) || extra.includes(id));
  const now = /* @__PURE__ */ new Date();
  const lights = ordered.map((id) => ({ ...lightState(card, room, id, markers.get(id), now, current.forecastOnly), extra: !ids.has(id) })).sort((a3, b3) => Number(!!b3.event) - Number(!!a3.event));
  const shutters = card._windowCovers([room]);
  const screens = card._covers(room).filter((id) => card._policy(id).kind === "screen");
  const mapped = card._openings(room);
  const openings = mapped.length ? mapped : (room.entities || []).filter((id) => id.startsWith("binary_sensor.") && ["door", "window", "opening", "garage_door"].includes(card._state(id)?.attributes?.device_class) && !room.excluded_entities?.includes(id));
  const temperature = card._temperature(room);
  return b2`<ha-card><section class=${"hpf-home hp-compact" + (room._spacious ? " hp-spacious" : "")} aria-label=${"Explorer " + room.name}
    @keydown=${(e6) => {
    if (e6.key === "Escape") card._close();
  }}>
    <div class="frame"><header>
      <div class="title-group">
        <div class="location inline">${card._config.room_only ? icon("layers") : b2`<button data-room-back
           aria-label="Revenir au plan" @click=${() => card._close()}>${icon("back")}</button>`}
          ${card._config.floor || card._config.level_name || card._model.floor}
          ${card._preferencesButton(room)}
        </div>
        <div class="room-title"><h2>${room.name}</h2>${temperature ? b2`<button class="temp" @click=${() => card._more(temperature)}>
          ${icon("thermo")}${usable(card._state(temperature)) ? card._temperatureText(room) : "—"}
        </button>` : A}</div>
      </div>
      ${summary(card, room, lights, shutters, openings)}
    </header>
    ${roomStatus(card, room)}
    <div class="layout">
      ${view(card, room, photo, illustration)}
      <aside ?data-ordered=${!!room.section_order?.length}>
        ${commands(card, room, lights, shutters, screens, openings)}
      </aside>
    </div>
    ${equipment(card, room, lights)}
    ${card._feedback ? b2`<div class="compact-feedback" role="status" aria-live="polite">${card._feedback}</div>` : A}
    ${card._error ? b2`<div role="alert">${card._error}</div>` : A}
    </div>
  </section></ha-card>`;
}

// node_modules/lit-html/directives/live.js
var l3 = e4(class extends i5 {
  constructor(r6) {
    if (super(r6), r6.type !== t3.PROPERTY && r6.type !== t3.ATTRIBUTE && r6.type !== t3.BOOLEAN_ATTRIBUTE) throw Error("The `live` directive is not allowed on child or event bindings");
    if (!r4(r6)) throw Error("`live` bindings can only contain a single expression");
  }
  render(r6) {
    return r6;
  }
  update(i7, [t6]) {
    if (t6 === E || t6 === A) return t6;
    const o9 = i7.element, l4 = i7.name;
    if (i7.type === t3.PROPERTY) {
      if (t6 === o9[l4]) return E;
    } else if (i7.type === t3.BOOLEAN_ATTRIBUTE) {
      if (!!t6 === o9.hasAttribute(l4)) return E;
    } else if (i7.type === t3.ATTRIBUTE && o9.getAttribute(l4) === t6 + "") return E;
    return p3(i7), t6;
  }
});

// src/candidate/home-plan-hours-view.js
var icon2 = (n7) => b2`<ha-icon icon=${"mdi:" + n7} aria-hidden="true"></ha-icon>`;
var locked = (h5) => h5.saving || h5.confirming || h5.reload;
function toggle(h5, id, label2) {
  const on = h5.values[id] === "on";
  return b2`<button type="button" class="hour-switch" data-hour=${id}
    aria-label=${label2} role="switch" aria-checked=${on} ?disabled=${locked(h5)}
    @click=${() => h5.set(id, on ? "off" : "on")}><i></i></button>`;
}
function timeInput(h5, id, label2) {
  return b2`<label class="hour-field">${label2}
    <input type="text" inputmode="numeric" required placeholder="HH:MM" maxlength="5" autocomplete="off"
      data-hour=${id} .value=${l3(h5.values[id] ?? "")}
      ?disabled=${locked(h5)} @focus=${(e6) => e6.target.select()}
      @input=${(e6) => {
    const raw = e6.target.value;
    h5.set(id, /^\d{4}$/.test(raw) ? raw.slice(0, 2) + ":" + raw.slice(2) : raw);
  }} />
    </label>`;
}
function offsetInput(h5, r6) {
  const id = r6.offset, value = Number(h5.values[id]);
  const step = (i7) => b2`<button aria-label=${i7 === 1 ? "Ajouter une minute" : "Retirer une minute"}
    ?disabled=${locked(h5) || value + i7 < 0 || value + i7 > 90}
    @click=${() => h5.set(id, String(value + i7))}>${i7 === 1 ? "+" : "−"}</button>`;
  return b2`<div class="hour-step">
    <span>Coucher du soleil<br><small>+ 0 à 90 min</small></span>
    <div>${step(-1)}<input type="number" min="0" max="90" step="1" required
      aria-label="Décalage solaire en minutes" data-hour=${id}
      .value=${l3(h5.values[id] ?? "")} ?disabled=${locked(h5)}
      @input=${(e6) => h5.set(id, e6.target.value)}>${step(1)}</div>
  </div>`;
}
function preview(h5) {
  const r6 = h5.rule, v3 = h5.values, row = r6[h5.profile], ranges = [];
  const { now } = localClock(h5.card);
  const add = (start, finish) => {
    if (Number.isFinite(start) && Number.isFinite(finish) && start < finish) ranges.push([start, finish]);
  };
  if (r6.kind === "day") {
    if (v3[r6.enabled] === "on") add(minute(v3[row.start]), minute(v3[r6.stop]) + (h5.extension?.extended ? 30 : 0));
  } else {
    const dusk = solarStart(h5.card, r6, v3[r6.offset]);
    if (r6.kind === "bedroom") {
      if (v3[r6.enabled] === "on") {
        add(0, minute(v3[row.end]));
        if (dusk < minute(v3[row.bed])) add(dusk, 1440);
      }
    } else {
      if (v3[r6.morning_enabled] === "on") add(minute(v3[row.start]), minute(v3[row.end]));
      if (v3[r6.evening_enabled] === "on") add(dusk, v3[r6.stop] === "00:00" ? 1440 : minute(v3[r6.stop]));
    }
  }
  const spans = ranges.map(([a3, b3]) => hm(a3) + " – " + hm(b3 % 1440)).join("  ·  ");
  return b2`<div class="hour-preview">
    <div class="pref-line"><b>${spans || "Aucune plage à afficher"}</b><span>${hm(now)}</span></div>
    <div class="hour-band" aria-hidden="true">
      ${ranges.map(([a3, b3]) => b2`<i style=${"left:" + a3 / 14.4 + "%;width:" + (b3 - a3) / 14.4 + "%"}></i>`)}
      ${Number.isFinite(now) ? b2`<b style=${"left:" + now / 14.4 + "%"}></b>` : A}
    </div>
    <small>Aperçu du profil · heure de la maison${r6.kind === "day" ? "" : " · soleil du jour"}</small>
  </div>`;
}
function daily(h5, r6, row) {
  const m3 = h5.target.marker, e6 = h5.extension;
  const extended = !!e6?.extended;
  const op = extended ? "cancel" : "extend";
  const script = m3.schedule.script_entity;
  const available2 = !locked(h5) && !h5.changes.length && !h5.issue() && (extended || e6?.canExtend) && h5.card._state(script)?.state === "off";
  return b2`<section class="hour-slot">
    <div class="pref-line"><h3>${icon2("calendar-clock")} Programme quotidien</h3>
      ${toggle(h5, r6.enabled, "Programme quotidien")}</div>
    <div class="hour-row">${timeInput(h5, row.start, "Allumage")}${timeInput(h5, r6.stop, "Fin · tous les jours")}</div>
    <p>Matin avant midi · fin de 18 h à 23 h 29.</p>
    <div class="pref-line hour-line"><b>Mode vacances</b>${toggle(h5, r6.vacation_mode, "Mode vacances")}</div>
    <p>${h5.values[r6.vacation_mode] === "on" ? "L’heure Vacances remplace tous les matins, week-end compris." : "Les horaires de semaine et de week-end s’appliquent."}</p>
  </section>
  <section class="hour-slot">
    <div class="pref-line"><h3>${icon2("clock-outline")} Ce soir uniquement</h3>
      <button data-hour-extra=${op} ?disabled=${!available2}
        @click=${() => {
    if (available2 && h5.active) {
      h5.extra = op;
      h5.update();
    }
  }}>${extended ? "Annuler +30 min" : "+30 min"}</button></div>
    <p>${h5.card._state(m3.status_entity)?.state?.match(/^(unavailable|unknown)$/) ? "État indisponible" : h5.card._state(m3.status_entity)?.state || "État inconnu"}</p>
  </section>`;
}
function shared(h5, r6, row) {
  const scene = r6.kind === "bedroom";
  const lamp = scene ? "Veilleuse" : h5.card._name(r6.accent);
  const focus = !scene && h5.target.marker;
  const solar = solarStart(h5.card, r6, h5.values[r6.offset]);
  const morning = b2`<section class="hour-slot">
    <div class="pref-line"><h3>${icon2("weather-sunset-up")} ${scene ? "Matin" : "Matin · groupe"}</h3>
      ${scene ? A : toggle(h5, r6.morning_enabled, "Allumage du matin")}</div>
    <div class="hour-row">${scene ? timeInput(h5, row.wake, "Lever") : timeInput(h5, row.start, "Allumage")}
      ${timeInput(h5, row.end, scene ? "Fin de veilleuse" : "Extinction")}</div>
    <p>${scene ? "Le lever change le statut de sommeil. Seule la scène Nuit est arrêtée en fin de matinée." : "Réglage commun au salon et à la salle à manger."} Avant 11 h.</p>
  </section>`;
  const evening = b2`<section class="hour-slot">
    <div class="pref-line"><h3>${icon2("weather-sunset-down")} ${lamp}</h3>
      ${toggle(h5, scene ? r6.enabled : r6.evening_enabled, "Allumage du soir")}</div>
    ${offsetInput(h5, r6)}
    <div class="hour-row"><div class="hour-field">Début aujourd’hui<strong>${hm(solar)}</strong></div>
      ${scene ? timeInput(h5, row.bed, "Coucher") : timeInput(h5, r6.stop, "Fin commune")}</div>
    <p>${scene ? "Décalage commun aux trois profils. Le coucher dépend du calendrier du lendemain et ne rallume rien." : "Décalage et fin pour tous les jours. Cette lampe seule s’allume le soir. Arrêt du groupe entre 21 h et minuit."}</p>
  </section>`;
  return focus ? b2`${evening}<p>Le matin, cette lampe suit le programme commun. Sélectionnez le groupe pour ajuster ses horaires.</p>` : b2`${morning}${evening}`;
}
function hoursBody(h5) {
  const r6 = h5.rule, room = h5.target.room, row = r6[h5.profile];
  const rooms = [...new Set(h5.targets.map((t6) => t6.room))];
  const options2 = h5.targets.filter((t6) => t6.room === room);
  if (h5.extra) {
    return b2`<h3>${h5.target.name}</h3><p>${h5.extra === "cancel" ? "Annuler la prolongation de ce soir ? Si l’heure habituelle est passée, la prise peut s’éteindre immédiatement." : "Décaler l’extinction de 30 minutes pour ce soir uniquement ?"}</p>`;
  }
  if (h5.confirming) return b2`<h3>Confirmer les horaires</h3>
    <p>${room.name} · ${h5.target.name}. Ces changements s’appliqueront sur tous les écrans.</p>
    <div class="hour-slot">${h5.changes.map((f4) => b2`<div class="hour-review"><b>${f4.label}</b>
      <span>${summaryValue(f4, h5.original[f4.id])} → ${summaryValue(f4, h5.values[f4.id])}</span></div>`)}</div>
    <p>Les nouvelles heures passées ne seront pas rejouées. La mise en pause suspend les allumages automatiques et conserve la sécurité d’extinction.</p>`;
  const guard = locked(h5) || h5.changes.length > 0;
  return b2`<div class="pref-pickers">
    <label class="hour-field">Pièce<select aria-label="Pièce programmée" ?disabled=${guard || rooms.length === 1}
      @change=${(e6) => h5.select(h5.targets.find((t6) => t6.room.id === e6.target.value))}>
      ${rooms.map((t6) => b2`<option value=${t6.id} .selected=${t6 === room}>${t6.name}</option>`)}
    </select></label>
    <label class="hour-field">Programme<select aria-label="Programme" ?disabled=${guard || options2.length === 1}
      @change=${(e6) => h5.select(options2[Number(e6.target.value)])}>
      ${options2.map((t6, i7) => b2`<option value=${i7} .selected=${t6 === h5.target}>${t6.name}</option>`)}
    </select></label>
  </div>
  <nav aria-label="Profil horaire">${Object.entries(profiles).map(([key, title2]) => b2`<button
    data-hour-profile=${key} aria-pressed=${key === h5.profile} @click=${() => {
    h5.profile = key;
    h5.update();
  }}>${title2}</button>`)}</nav>
  ${preview(h5)}
  ${r6.kind === "day" ? daily(h5, r6, row) : shared(h5, r6, row)}
  <p>Changer d’onglet ou de profil ne change pas le calendrier de la maison. Les heures sont partagées. Une pause conserve l’arrêt de sécurité.</p>`;
}
async function applyExtra(h5) {
  const op = h5.extra, m3 = h5.target.marker, id = m3.schedule.script_entity;
  const eligible = op === "extend" ? h5.extension?.canExtend : h5.extension?.extended;
  if (!h5.active || h5.saving || !eligible || h5.card._state(id)?.state !== "off" || h5.issue()) {
    h5.message = "Échéance modifiée ou indisponible. Vérifiez la tuile.";
    h5.extra = null;
    h5.update();
    return;
  }
  h5.saving = true;
  h5.update();
  try {
    if (!await bounded(h5.card._send(id, "script.turn_on", { variables: { operation: op } }))) throw Error("refused");
    for (let i7 = 0; i7 < 50 && h5.active && h5.extension?.extended !== (op === "extend"); i7++)
      await new Promise((resolve) => setTimeout(resolve, 100));
    h5.message = h5.extension?.extended === (op === "extend") ? "Échéance confirmée." : "Retour non confirmé. Vérifiez la prise.";
  } catch {
    h5.message = "Modification non confirmée. Vérifiez la tuile.";
  } finally {
    h5.saving = false;
    h5.extra = null;
    h5.update();
  }
}
function hoursFooter(h5) {
  const issue = h5.saving ? "" : h5.issue(), review2 = h5.confirming || h5.extra;
  return b2`<div class="pref-buttons">
    <button data-hour-discard ?disabled=${h5.saving}
      @click=${() => {
    if (review2) {
      h5.extra = null;
      h5.confirming = false;
      h5.update();
    } else h5.select(h5.target);
  }}>${review2 ? "Retour" : issue || h5.reload ? "Recharger" : "Annuler"}</button>
    <button class="hour-save" data-hour-save ?disabled=${!!issue || h5.saving || h5.reload || !h5.extra && !h5.changes.length}
      @click=${() => h5.extra ? applyExtra(h5) : h5.save()}>
      ${h5.saving ? "Enregistrement…" : review2 ? "Confirmer" : "Appliquer à la maison"}</button>
  </div>
  <p role="status" class=${issue || h5.reload ? "hour-error" : ""}>${h5.reload ? h5.message : issue || h5.message || (h5.changes.length ? "Appliquez ou annulez avant de changer de programme." : "Horaires Home Assistant · tous les écrans")}</p>`;
}

// src/candidate/home-plan-program-draft.js
var clone = (x2) => JSON.parse(JSON.stringify(x2));
var within = (n7, min, max) => Number.isInteger(n7) && n7 >= min && n7 <= max;
var validId = (id) => typeof id === "string" && id !== "light.all" && /^light\.[a-z0-9_]+$/.test(id);
var signature = (l4) => JSON.stringify([!!l4.custom, l4.roomId, l4.active, l4.profiles]);
var labels = ["Semaine", "Week-end", "Vacances"];
var hasSlots = (l4) => l4.profiles.some((list) => list.length);
var solarMinute = (sun2, e6) => {
  if (e6?.kind === "fixed") return e6.n;
  return ["set", "rise"].includes(e6?.kind) && Number.isFinite(sun2?.[e6.kind]) && within(e6.n, -360, 360) ? Math.floor(sun2[e6.kind]) + e6.n : NaN;
};
var sameScene = (s6, t6) => t6.enabled && t6.action === "stars" && t6.value === s6.value && ["a", "b"].every((k2) => s6[k2].kind === t6[k2].kind && s6[k2].n === t6[k2].n);
function eligibleScenes(light, scenes) {
  if (light.noScenes || light.season) return [];
  return scenes.filter((s6) => /^scene\.[a-z0-9_]+$/.test(s6.id) && s6.id !== "scene.all" && light.area_id && s6.area_id === light.area_id);
}
function actionError(light, s6, scenes) {
  if (light.season && s6.action !== "bulb") return "La prise saisonnière prend en charge la marche et l’arrêt.";
  switch (s6.action) {
    case "bulb":
      return s6.value === null ? "" : "Allumage simple sans paramètre.";
    case "sun":
      return ["dim", "temp"].includes(light.cap) && within(s6.value, 1, 100) ? "" : "Luminosité incompatible ou hors limites (1 à 100 %).";
    case "temp":
      return light.cap === "temp" && within(s6.value, light.minK, light.maxK) ? "" : "Température incompatible ou hors limites pour cette lumière.";
    case "stars":
      return eligibleScenes(light, scenes).some((x2) => x2.id === s6.value) ? "" : "Choisissez une scène disponible dans cette pièce.";
    default:
      return "Action inconnue.";
  }
}
function validate(light, profiles3, sun2, scenes) {
  if (!Array.isArray(profiles3) || profiles3.length !== 3) return "Trois profils sont nécessaires.";
  let latestCarry = 0, earliestStart = 1440;
  for (const [p4, slots] of profiles3.entries()) {
    if (!Array.isArray(slots) || slots.length > 24) return "Maximum de 24 plages par profil.";
    const active = [];
    for (const [i7, s6] of slots.entries()) {
      if (!s6 || typeof s6.enabled !== "boolean") return "Plage non valide.";
      const a3 = solarMinute(sun2, s6.a), b3 = solarMinute(sun2, s6.b);
      if (!within(a3, 0, 1439) || !within(b3, 0, 1439)) return "Horaire indisponible ou en dehors de la journée.";
      if (a3 === b3) return "Choisissez deux horaires distincts.";
      const error = actionError(light, s6, scenes);
      if (error) return error;
      if (["P", light.id, p4, i7, s6.a.kind, s6.a.n, s6.b.kind, s6.b.n, s6.action, s6.value, +s6.enabled].join("|").length > 255)
        return "L’identifiant de la lumière ou de la scène est trop long.";
      if (!s6.enabled) continue;
      const end = a3 > b3 ? b3 + 1440 : b3;
      if (active.some(([x2, y3]) => a3 < y3 && end > x2)) return labels[p4] + " · chevauchement avec une autre plage active.";
      active.push([a3, end]);
      latestCarry = Math.max(latestCarry, end - 1440);
      earliestStart = Math.min(earliestStart, a3);
    }
  }
  return latestCarry > earliestStart ? "Chevauchement entre une plage de nuit et le début du jour suivant." : "";
}
var ProgramDraft = class {
  profile = 0;
  editor = null;
  message = "";
  saving = false;
  confirming = false;
  reload = false;
  constructor(p4, adapter = { catalog, persist }) {
    this.p = p4;
    this.card = p4.card;
    this.user = this.card.hass?.user?.id;
    this.adapter = adapter;
    this.roomId = p4.roomId;
    this.lightId = p4.scope === "light" ? p4.lightId : null;
    this.read();
  }
  read() {
    const source2 = this.adapter.catalog(this.p);
    this.stamp = source2.stamp;
    this.error = source2.error;
    this.sun = source2.sun;
    this.clock = source2.now;
    this.sceneList = source2.scenes || [];
    this.rooms = clone(source2.rooms);
    this.linkable = clone(source2.linkable || []);
    this.byId = /* @__PURE__ */ new Map();
    this.original = /* @__PURE__ */ Object.create(null);
    for (const room of this.rooms) {
      room.lights = room.lights.filter((l4) => validId(l4.id)).map((l4) => {
        if (!this.byId.has(l4.id)) {
          this.byId.set(l4.id, l4);
          this.original[l4.id] = clone(l4);
        }
        return this.byId.get(l4.id);
      });
    }
    this.roomId = this.room?.id ?? this.rooms[0]?.id;
    this.lightId = this.lights.find((l4) => l4.id === this.lightId)?.id ?? this.lights[0]?.id;
    this.editor = null;
    this.reload = this.confirming = false;
  }
  get active() {
    const c6 = this.card;
    return !!(c6.isConnected && c6._prefs === this.p && this.p.hours === this && c6.hass?.user?.is_admin && this.user && c6.hass.user.id === this.user && !c6.editMode);
  }
  get editable() {
    return this.active && !this.saving && !this.confirming && !this.reload;
  }
  get room() {
    return this.rooms.find((r6) => r6.id === this.roomId);
  }
  get lights() {
    return this.room?.lights || [];
  }
  get light() {
    return this.byId.get(this.lightId);
  }
  get slots() {
    return this.light?.profiles[this.profile] || [];
  }
  get scenes() {
    return this.light ? eligibleScenes(this.light, this.sceneList) : [];
  }
  get hasLegacy() {
    return this.active && hourTargets(this.p).some((t6) => t6.room.id === this.roomId);
  }
  get changes() {
    return [...this.byId.values()].filter((l4) => !this.original[l4.id] || signature(l4) !== signature(this.original[l4.id]));
  }
  get pairNotice() {
    const pair = this.changes.filter((l4) => l4.pair);
    if (!pair.length) return "";
    return pair.some((l4) => l4.custom) ? "La scène commune est remplacée pour les deux lumières. Les plages désynchronisées utilisent un allumage simple." : "Les deux lumières reprennent la scène commune.";
  }
  update() {
    this.card.requestUpdate();
  }
  notify(message, ok = false) {
    this.message = message;
    this.update();
    return ok;
  }
  legacy() {
    if (!this.editable || this.editor || this.changes.length || !this.hasLegacy) return;
    this.p.openSharedHours();
    const shared2 = this.p.hours;
    const here = shared2.targets.filter((t6) => t6.room.id === this.roomId);
    shared2.select(here.find((t6) => t6.marker?.entity === this.lightId) || here[0]);
  }
  selectRoom(id) {
    if (!this.editable || this.editor || !this.rooms.some((r6) => r6.id === id)) return false;
    this.roomId = id;
    this.lightId = this.lights[0]?.id;
    return this.notify("", true);
  }
  selectLight(id) {
    if (!this.editable || this.editor || !this.lights.some((l4) => l4.id === id)) return false;
    this.lightId = id;
    return this.notify("", true);
  }
  selectProfile(i7) {
    if (!this.editable || this.editor || !within(i7, 0, 2)) return false;
    this.profile = i7;
    return this.notify("", true);
  }
  setClock(n7) {
    if (!this.active || !within(n7, 0, 1439)) return;
    this.clock = n7;
    this.update();
  }
  link(id) {
    if (!this.editable || !this.room || !validId(id) || this.byId.has(id)) return false;
    const i7 = this.linkable.findIndex((l5) => l5.id === id);
    if (i7 < 0) return false;
    const [l4] = this.linkable.splice(i7, 1);
    l4.roomId = this.roomId;
    l4.custom = true;
    this.room.lights.push(l4);
    this.byId.set(id, l4);
    this.lightId = id;
    return this.notify("Lumière ajoutée au brouillon.", true);
  }
  check(slot2, index) {
    if (!this.light || !within(index, -1, this.slots.length - 1)) return "Plage introuvable.";
    const list = this.slots.slice();
    list[index === -1 ? list.length : index] = slot2;
    const next = this.light.profiles.slice();
    next[this.profile] = list;
    return validate(this.light, next, this.sun, this.sceneList);
  }
  // A native whole-room scene cannot target just one of its members. Migrate
  // both members together and never recall it for an unmatched inherited run.
  modified() {
    const l4 = this.light, other = this.byId.get(l4.pair);
    const members = other ? [l4, other] : [l4];
    if (members.every((m3) => {
      const base = this.original[m3.id];
      return base && !base.custom && signature({ ...m3, custom: false }) === signature(base);
    })) {
      for (const m3 of members) m3.custom = false;
      return this.notify("Horaires inchangés.", true);
    }
    l4.custom = true;
    if (other) {
      other.custom = true;
      for (const [member, peer] of [[l4, other], [other, l4]]) {
        const shared2 = new Set(member.origin?.profiles.flat().filter((s6) => s6.action === "stars").map((s6) => s6.value));
        member.profiles.forEach((list, p4) => {
          for (const s6 of list) {
            if (!member.active || !s6.enabled || s6.action !== "stars" || !shared2.has(s6.value)) continue;
            if (peer.active && peer.profiles[p4].some((t6) => sameScene(s6, t6))) continue;
            s6.action = "bulb";
            s6.value = null;
          }
        });
      }
    }
    return this.notify(this.pairNotice || "Modification dans le brouillon.", true);
  }
  put(slot2, index, activate) {
    if (!this.editable) return false;
    const error = this.check(slot2, index);
    if (error) return this.notify(error);
    const l4 = this.light;
    if (!l4.active && (activate ?? !hasSlots(l4))) l4.active = true;
    this.slots[index === -1 ? this.slots.length : index] = clone(slot2);
    this.slots.sort((x2, y3) => solarMinute(this.sun, x2.a) - solarMinute(this.sun, y3.a));
    return this.modified();
  }
  toggleLight(id) {
    if (!this.selectLight(id)) return false;
    if (!hasSlots(this.light)) return this.notify("Ajoutez une plage pour activer la programmation.");
    this.light.active = !this.light.active;
    return this.modified();
  }
  toggleSlot(i7) {
    if (!within(i7, 0, this.slots.length - 1)) return false;
    return this.put({ ...this.slots[i7], enabled: !this.slots[i7].enabled }, i7, false);
  }
  remove(i7) {
    if (!this.editable || !within(i7, 0, this.slots.length - 1)) return false;
    this.slots.splice(i7, 1);
    if (!hasSlots(this.light)) this.light.active = false;
    return this.modified();
  }
  checkCopy(targets) {
    if (!this.light || !Array.isArray(targets) || !targets.length || !targets.every((i7) => within(i7, 0, 2) && i7 !== this.profile)) return "Choisissez un autre profil.";
    return validate(
      this.light,
      this.light.profiles.map((list, i7) => targets.includes(i7) ? this.slots : list),
      this.sun,
      this.sceneList
    );
  }
  copy(targets) {
    if (!this.editable) return false;
    const error = this.checkCopy(targets);
    if (error) return this.notify(error);
    for (const i7 of targets) this.light.profiles[i7] = clone(this.slots);
    return this.modified();
  }
  restore() {
    if (!this.editable || !this.light?.custom) return false;
    const pair = [this.light, this.byId.get(this.light.pair)].filter(Boolean);
    if (pair.some((l4) => !l4.origin)) return this.notify("Programme d’origine indisponible.");
    for (const l4 of pair) {
      l4.profiles = clone(l4.origin.profiles);
      l4.active = l4.origin.active;
      l4.custom = false;
    }
    return this.notify(this.pairNotice || "Horaires d’origine rétablis dans le brouillon.", true);
  }
  issue() {
    if (!this.active) return "Session modifiée. Rouvrez les horaires.";
    if (this.error) return this.error;
    const live = this.adapter.catalog(this.p);
    if (live.error) return live.error;
    if (typeof this.stamp !== "string" || !this.stamp || live.stamp !== this.stamp)
      return "Horaires modifiés sur un autre écran. Rechargez les valeurs.";
    const allowed = new Map([...live.rooms.flatMap((r6) => r6.lights), ...live.linkable || []].map((l4) => [l4.id, l4]));
    for (const l4 of this.changes) {
      const source2 = allowed.get(l4.id);
      if (!validId(l4.id) || !source2 || this.byId.get(l4.id) !== l4) return "Lumière introuvable. Rechargez les valeurs.";
      if (source2.pair && this.byId.get(source2.pair)?.custom !== l4.custom) return "Scène commune incomplète.";
      if (source2.season && source2.blocked) return source2.blocked;
      if (!l4.custom) continue;
      if (l4.active && source2.blocked) return source2.blocked;
      const error = validate(source2, l4.profiles, live.sun, live.scenes || []);
      if (error) return l4.name + " · " + error;
    }
    return "";
  }
  discard() {
    if (!this.active || this.saving) return false;
    this.read();
    return this.notify("Horaires rechargés.", true);
  }
  unconfirm() {
    if (!this.saving) {
      this.confirming = false;
      this.update();
    }
  }
  async save() {
    if (!this.active || this.editor || this.saving || this.reload || !this.changes.length) return;
    const error = this.issue();
    if (error) return this.notify(error);
    if (!this.confirming) {
      this.confirming = true;
      this.update();
      return;
    }
    this.saving = true;
    this.notify("Enregistrement en cours…");
    try {
      await bounded(this.adapter.persist(this), 2e4);
      if (!this.active) return;
      this.read();
      this.message = "Horaires confirmés par Home Assistant.";
    } catch {
      this.reload = true;
      this.message = "Enregistrement non confirmé. Rechargez les horaires avant toute nouvelle tentative.";
    } finally {
      this.confirming = false;
      this.saving = false;
      if (this.active) this.update();
    }
  }
};

// src/candidate/home-plan-program-view.js
var profiles2 = ["Semaine", "Week-end", "Vacances"];
var keys = ["weekday", "weekend", "vacation"];
var edges = { fixed: "Heure fixe", rise: "Lever du soleil", set: "Coucher du soleil" };
var actions = {
  bulb: ["Allumage simple", "lightbulb-outline"],
  sun: ["Luminosité", "brightness-6"],
  stars: ["Scène", "creation-outline"],
  temp: ["Température", "thermometer"]
};
var icon3 = (name) => b2`<ha-icon aria-hidden="true" icon=${"mdi:" + name}></ha-icon>`;
var lampIcon = (l4) => icon3(/^mdi:[a-z0-9-]+$/.test(l4.icon) ? l4.icon.slice(4) : "lightbulb-outline");
var count = (list) => list.filter((s6) => s6.enabled).length;
var plural = (n7) => n7 === 1 ? "1 plage" : n7 + " plages";
var hasSlots2 = (l4) => l4.profiles.some((list) => list.length);
var unavailable = (l4) => !["on", "off"].includes(l4.state);
var locked2 = (h5) => !!(h5.saving || h5.reload || h5.confirming || h5.editor);
var pad2 = (n7) => String(n7).padStart(2, "0");
var time2 = (n7) => Number.isFinite(n7) ? pad2(Math.floor(n7 / 60) % 24) + ":" + pad2(n7 % 60) : "—";
var pc2 = (m3) => m3 / 14.4 + "%";
var validMinute = (m3) => Number.isInteger(m3) && m3 >= 0 && m3 < 1440;
var solarTime = (n7) => Number.isFinite(n7) && n7 >= 0 && n7 < 1440 ? time2(Math.floor(n7)) : "—";
var note = (l4) => l4.note ? b2`<p>${l4.note}</p>` : A;
var toggle2 = (on, label2, run, disabled, id) => b2`
  <button type="button" class="hour-switch" data-program-toggle=${id}
    aria-label=${label2} title=${label2} role="switch" aria-checked=${on}
    ?disabled=${disabled} @click=${run}><i></i></button>`;
function title(h5, s6) {
  if (s6.action === "sun") return s6.value + " %";
  if (s6.action === "temp") return Number(s6.value).toLocaleString("fr-FR") + " K";
  if (s6.action === "stars") return (h5.sceneList ?? h5.scenes).find((x2) => x2.id === s6.value)?.name || "Scène indisponible";
  return actions[s6.action]?.[0] || "Action indisponible";
}
function source(edge) {
  if (edge.kind === "fixed") return time2(edge.n);
  return (edge.kind === "rise" ? "Lever" : "Coucher") + (edge.n === 0 ? "" : (edge.n < 0 ? " −" : " +") + Math.abs(edge.n) + " min");
}
function minute2(h5, e6) {
  if (e6.kind === "fixed") return e6.n;
  const anchor = h5.sun?.[e6.kind];
  return Number.isFinite(anchor) ? Math.floor(anchor) + e6.n : NaN;
}
function bounds(h5, s6) {
  const a3 = minute2(h5, s6.a), b3 = minute2(h5, s6.b);
  if (!validMinute(a3) || !validMinute(b3) || a3 === b3) return null;
  return [a3, b3 <= a3 ? b3 + 1440 : b3];
}
function label(h5, s6) {
  const pair = bounds(h5, s6);
  return pair ? time2(pair[0]) + " – " + time2(pair[1]) + (pair[1] >= 1440 ? " (+1 j)" : "") : source(s6.a) + " → " + source(s6.b);
}
function pieces(h5, s6) {
  const pair = bounds(h5, s6);
  if (!pair) return [];
  const [a3, b3] = pair;
  return b3 > 1440 ? [[a3, 1440], [0, b3 - 1440]] : [pair];
}
async function focusAfter(h5, host, selector, opener) {
  await h5.card?.updateComplete;
  if (!host?.isConnected) return;
  const el = opener?.isConnected && !opener.disabled ? opener : host.querySelector(selector) || host.querySelector(".pg-title h3");
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: el.matches("h3") ? "start" : "nearest" });
}
function openEditor(h5, event, editor2) {
  if (locked2(h5)) return;
  h5.message = "";
  h5.editor = { ...editor2, host: event.currentTarget.closest("dialog"), opener: event.currentTarget };
  h5.update();
  focusAfter(h5, h5.editor.host, "[data-program-editor]");
}
function cancelProgramEditor(h5) {
  const e6 = h5.editor;
  if (!e6 || h5.saving) return;
  h5.editor = null;
  h5.update();
  focusAfter(h5, e6.host, "[data-program-add]", e6.opener);
}
function lampStatus(h5, l4) {
  if (!hasSlots2(l4)) return "Sans programme";
  if (!l4.active) return "En pause";
  const n7 = count(l4.profiles[h5.profile]);
  return n7 ? plural(n7) : "Aucune plage active";
}
function sidebar(h5) {
  const guard = locked2(h5);
  const pick = (event, l4, switching) => {
    const host = event.currentTarget.closest("dialog");
    if (switching && hasSlots2(l4)) {
      h5.toggleLight(l4.id);
      return;
    }
    h5.selectLight(l4.id);
    if (switching && h5.light?.id === l4.id && !hasSlots2(h5.light)) edit(h5, event, -1);
    else focusAfter(h5, host, ".pg-title h3");
  };
  return b2`<aside class="pg-side" aria-label="Lumières par pièce">
    <span class="pg-label">Pièce</span>
    <select aria-label="Choisir une pièce" data-program-room ?disabled=${guard || h5.rooms.length < 2}
      @change=${(e6) => h5.selectRoom(e6.target.value)}>
      ${h5.rooms.map((r6) => b2`<option value=${r6.id} .selected=${r6.id === h5.roomId}>${r6.name}</option>`)}
    </select>
    <div class="pg-row"><span class="pg-label">Lumières</span><small>${h5.lights.length}</small></div>
    <div class="pg-lamps">
      ${h5.lights.map((l4) => b2`<div class="pg-lamp" ?data-selected=${l4.id === h5.light?.id}>
        <button type="button" class="pg-pick" data-program-light=${l4.id}
          ?disabled=${guard} aria-pressed=${l4.id === h5.light?.id} @click=${(e6) => pick(e6, l4, false)}>
          <span class="pg-icon" ?data-enabled=${l4.active}>${lampIcon(l4)}</span>
          <span class="pg-meta"><b>${l4.name}</b><small>${lampStatus(h5, l4)}${unavailable(l4) ? " · Indispo." : ""}</small></span>
        </button>
        ${toggle2(
    l4.active,
    (l4.active ? "Suspendre" : "Activer") + " la programmation de " + l4.name,
    (e6) => pick(e6, l4, true),
    guard,
    l4.id
  )}
      </div>`)}
    </div>
    ${h5.linkable?.length ? b2`<button data-program-link ?disabled=${guard}
      @click=${(e6) => openEditor(h5, e6, { kind: "link", id: "" })}>${icon3("plus")}Ajouter une lumière</button>` : A}
    ${h5.hasLegacy ? b2`<button data-program-legacy ?disabled=${guard || !!h5.changes.length}
      @click=${() => h5.legacy()}>${icon3("tune-variant")}Réglages communs</button>` : A}
    <div class="pg-legend">${icon3("information-outline")}
      <span>Les interrupteurs règlent la programmation. Enregistrez pour appliquer les changements sur tous les écrans.</span>
    </div>
  </aside>`;
}
function selection(h5) {
  const l4 = h5.light;
  return b2`
    <div class="pg-title">
      <span class="pg-icon" ?data-enabled=${l4.active}>${lampIcon(l4)}</span>
      <div><h3 tabindex="-1">${l4.name}</h3>
        <p><b>${l4.active ? "Programmation active" : hasSlots2(l4) ? "Programmation en pause" : "Sans programme"}</b>
          · ${l4.cap === "temp" ? "Blanc variable" : l4.cap === "dim" ? "Intensité variable" : "Marche / arrêt"}</p>
      </div>
    </div>
    ${unavailable(l4) ? b2`<div class="pg-alert">${icon3("alert-circle-outline")} État de la lumière indisponible. Les horaires restent visibles.</div>` : A}
    ${note(l4)}
    <div class="pg-profile">
      <div class="pg-tabs" role="group" aria-label="Profil de journée">
        ${profiles2.map((p4, i7) => b2`<button data-hour-profile=${keys[i7]} aria-pressed=${h5.profile === i7} ?disabled=${locked2(h5)}
          @click=${() => h5.selectProfile(i7)}>${p4}<small>${count(l4.profiles[i7])}</small></button>`)}
      </div>
      <button data-program-copy aria-label="Copier vers un autre profil" title="Copier vers un autre profil"
        ?disabled=${locked2(h5) || !h5.slots.length}
        @click=${(e6) => openEditor(h5, e6, { kind: "copy", targets: /* @__PURE__ */ new Set() })}>
        ${icon3("content-copy")}<span class="pg-copy-text">Copier</span>
      </button>
    </div>`;
}
var stars2 = Array.from({ length: 46 }, (_2, i7) => ({ x: i7 * 41.758 % 100, y: i7 * 128.726 % 71 + 3 }));
function daylight2(sun2) {
  if (!sun2 || !Number.isFinite(sun2.rise) || !Number.isFinite(sun2.set) || sun2.rise < 0 || sun2.set >= 1440 || sun2.set <= sun2.rise) return A;
  const r6 = sun2.rise, s6 = sun2.set, mid = (r6 + s6) / 2;
  const path = `M0 72 Q${r6 * 0.77} 87 ${r6} 64 Q${mid} -36 ${s6} 64 Q${s6 + (1440 - s6) * 0.4} 87 1440 72`;
  return b2`
    ${stars2.map(({ x: x2, y: y3 }, i7) => x2 < r6 / 14.4 || x2 > s6 / 14.4 ? b2`<i class="pg-star"
      style=${`left:${x2}%;top:${y3}%;opacity:${0.15 + i7 % 5 * 0.1}`}></i>` : A)}
    <svg viewBox="0 0 1440 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id="pg-haze" x2="0" y2="1">
          <stop stop-color="#f8be70" stop-opacity=".38"/><stop offset="1" stop-color="#f3a45e" stop-opacity=".02"/>
        </linearGradient>
        <linearGradient id="pg-line">
          <stop stop-color="#5965a6"/><stop offset=${pc2(r6)} stop-color="#c5a5c4"/>
          <stop offset=${pc2(mid)} stop-color="#ffe294"/><stop offset=${pc2(s6)} stop-color="#eab88d"/>
          <stop offset="1" stop-color="#5965a6"/>
        </linearGradient>
      </defs>
      <path d="M0 64H1440" stroke="#c3ccff44" vector-effect="non-scaling-stroke" stroke-dasharray="3 5"/>
      <path d=${path + " L1440 90 H0 Z"} fill="url(#pg-haze)"/>
      <path d=${path} stroke="url(#pg-line)" fill="none" stroke-width="1.7" vector-effect="non-scaling-stroke"/>
      <path d=${`M${r6} 64V89M${s6} 64V89`} stroke="#fdd79c" vector-effect="non-scaling-stroke" stroke-dasharray="3 3"/>
    </svg>
    <i class="pg-sun" style=${"left:" + pc2(mid)}></i>
    ${[r6, s6].map((x2, i7) => b2`<span class="pg-event"
      style=${"left:clamp(23px," + pc2(x2 + (i7 ? 135 : -135)) + ",100% - 23px)"}>${time2(Math.floor(x2))}</span>`)}`;
}
function preview2(h5) {
  const clock3 = h5.clock, now = validMinute(clock3), pos = pc2(clock3);
  const list = h5.slots.filter((s6) => s6.enabled);
  const runs = list.flatMap((s6) => pieces(h5, s6).map(([a3, b3]) => ({ a: a3, b: b3, s: s6 })));
  const current = h5.light.active && now && runs.find(({ a: a3, b: b3 }) => a3 <= clock3 && clock3 < b3)?.s;
  const unknown = list.some((s6) => !bounds(h5, s6));
  const status = !hasSlots2(h5.light) ? "Sans programme" : !h5.light.active ? "En pause" : !now ? "Heure indisponible" : current ? title(h5, current) : unknown ? "Aperçu incomplet" : "Hors plage";
  return b2`<div>
    <div class="pg-graph" role="group" aria-label="Aperçu de la programmation">
      <div class="pg-row">
        <h4>Aperçu sur 24 h</h4>
        <span class="pg-status ${current ? "pg-highlight" : ""}">
          ${icon3(actions[current?.action]?.[1] || "lightbulb-outline")}${status}
        </span>
      </div>
      <div class="pg-plot">
        <div aria-hidden="true">
          ${daylight2(h5.sun)}
          <div class="pg-band" ?data-paused=${!h5.light.active}>
            ${runs.map(({ a: a3, b: b3 }) => b2`<i style=${"left:" + pc2(a3) + ";width:" + pc2(b3 - a3)}></i>`)}
          </div>
          ${now ? b2`<i class="pg-pointer" style=${"left:" + pos}></i>
            <b class="pg-clock" style=${"left:clamp(19px," + pos + ",100% - 19px)"}>${time2(clock3)}</b>` : A}
        </div>
        <input data-program-clock type="range" min="0" max="1439" step="1" .value=${String(now ? clock3 : 0)}
          aria-label="Simuler une heure de la journée" aria-valuetext=${time2(clock3) + " · " + status}
          @input=${(e6) => h5.setClock(e6.target.valueAsNumber)}>
      </div>
      <div class="pg-ticks">${[0, 6, 12, 18, 24].map((t6) => b2`<span>${t6} h</span>`)}</div>
    </div>
    <div class="pg-row pg-hint"><span>Déplacez le curseur pour simuler l’heure.</span>
      <span>Lever ${solarTime(h5.sun?.rise)} · coucher ${solarTime(h5.sun?.set)}</span>
    </div>
  </div>`;
}
function slotRow(h5, s6, i7) {
  const pair = bounds(h5, s6);
  const clock3 = pair ? time2(pair[0]) + " → " + time2(pair[1]) : "Heure indisponible";
  const solar = [s6.a, s6.b].filter((e6) => e6.kind !== "fixed").map(source).join(" → ");
  const description = label(h5, s6);
  const glyph2 = s6.a.kind === "set" ? "weather-sunset-down" : s6.a.kind === "rise" ? "weather-sunset-up" : "clock-outline";
  return b2`<div class="pg-slot" ?data-paused=${!s6.enabled}>
    <button class="pg-time" ?disabled=${locked2(h5)} aria-label=${"Modifier la plage de " + description}
      @click=${(e6) => edit(h5, e6, i7)}>
      <span class="pg-icon" ?data-enabled=${s6.enabled}>${icon3(glyph2)}</span>
      <span><strong>${clock3}</strong> ${pair?.[1] >= 1440 ? b2`<em>+1 j</em>` : A}
        <small>${s6.enabled ? solar || "Heures fixes" : "Plage en pause"}</small>
      </span>
      <span class="pg-action">${icon3(actions[s6.action]?.[1] || "alert")}${title(h5, s6)}</span>
    </button>
    <div class="pg-tools">
      ${toggle2(s6.enabled, (s6.enabled ? "Suspendre" : "Activer") + " la plage " + description, () => h5.toggleSlot(i7), locked2(h5), i7)}
      <button data-program-edit=${i7} ?disabled=${locked2(h5)} title="Modifier" aria-label=${"Modifier " + description}
        @click=${(e6) => edit(h5, e6, i7)}>${icon3("pencil-outline")}</button>
      <button data-program-remove=${i7} ?disabled=${locked2(h5)} title="Supprimer" aria-label=${"Supprimer " + description}
        @click=${(e6) => openEditor(h5, e6, { kind: "delete", slot: s6, index: i7 })}>${icon3("trash-can-outline")}</button>
    </div>
  </div>`;
}
function blankSlot(h5) {
  const slot2 = (a3, b3) => ({ a: { kind: "fixed", n: a3 }, b: { kind: "fixed", n: b3 }, action: "bulb", value: null, enabled: true });
  for (const [a3, b3] of [[420, 510], [1020, 1320], [720, 780], [30, 90]]) {
    const s6 = slot2(a3, b3);
    if (!h5.check(s6, -1)) return s6;
  }
  for (let n7 = 0; n7 < 1440; n7 += 15) {
    const s6 = slot2(n7, (n7 + 15) % 1440);
    if (!h5.check(s6, -1)) return s6;
  }
  return slot2(720, 780);
}
function edit(h5, event, index) {
  if (locked2(h5) || !h5.light) return;
  const slot2 = index < 0 ? blankSlot(h5) : structuredClone(h5.slots[index]);
  const display = {}, sign = {};
  for (const k2 of ["a", "b"]) {
    const e6 = slot2[k2];
    display[k2] = e6.kind === "fixed" ? time2(e6.n) : String(Math.abs(e6.n));
    sign[k2] = e6.n < 0 ? -1 : 1;
  }
  openEditor(h5, event, { kind: "slot", slot: slot2, index, display, sign, activate: h5.light.active || !hasSlots2(h5.light) });
}
function edgeField(h5, k2) {
  const { slot: slot2, sign, display } = h5.editor, edge = slot2[k2], start = k2 === "a";
  const label2 = start ? "début" : "fin";
  const changeKind = (kind) => {
    const resolved = minute2(h5, edge);
    edge.kind = kind;
    edge.n = kind === "fixed" && validMinute(resolved) ? resolved : 0;
    display[k2] = kind === "fixed" ? time2(edge.n) : "0";
    sign[k2] = 1;
    h5.update();
  };
  const setOffset = (raw) => {
    display[k2] = raw;
    edge.n = /^\d{1,3}$/.test(raw) ? Number(raw) * sign[k2] : NaN;
    h5.update();
  };
  const setTime = (raw) => {
    const v3 = /^\d{4}$/.test(raw) ? raw.slice(0, 2) + ":" + raw.slice(2) : raw;
    display[k2] = v3;
    edge.n = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v3) ? Number(v3.slice(0, 2)) * 60 + Number(v3.slice(3)) : NaN;
    h5.update();
  };
  return b2`<fieldset>
    <legend>${start ? "Début · allumage" : "Fin · extinction"}</legend>
    <div class="pg-inputs">
      <select aria-label=${"Repère de " + label2} data-program-kind=${k2}
        @change=${(e6) => changeKind(e6.target.value)}>
        ${Object.entries(edges).map(([id, name]) => b2`<option value=${id} .selected=${edge.kind === id}>${name}</option>`)}
      </select>
      ${edge.kind === "fixed" ? b2`<input type="text" aria-label=${"Heure de " + label2} data-program-time=${k2}
        placeholder="HH:MM" inputmode="numeric" autocomplete="off" maxlength="5" required
        .value=${display[k2]} @focus=${(e6) => e6.target.select()} @input=${(e6) => setTime(e6.target.value)}
        @blur=${(e6) => {
    const v3 = e6.target.value;
    if (/^\d:\d\d$/.test(v3)) setTime("0" + v3);
    else if (/^\d{3}$/.test(v3)) setTime("0" + v3);
  }}>` : b2`<div class="pg-shift">
        <select aria-label=${"Sens du décalage · " + label2} data-program-sign=${k2}
          @change=${(e6) => {
    sign[k2] = Number(e6.target.value);
    setOffset(display[k2]);
  }}>
          <option value="-1" .selected=${sign[k2] === -1}>Avant</option>
          <option value="1" .selected=${sign[k2] === 1}>Après</option>
        </select>
        <input type="number" aria-label=${"Décalage en minutes · " + label2} data-program-offset=${k2}
          inputmode="numeric" required step="1" min="0" max="360" .value=${display[k2]}
          @input=${(e6) => setOffset(e6.target.value)}><small>min</small>
      </div>`}
    </div>
  </fieldset>`;
}
function actionFields(h5) {
  const l4 = h5.light, s6 = h5.editor.slot;
  const available2 = ["bulb"];
  if (l4.cap === "dim" || l4.cap === "temp") available2.push("sun");
  if (h5.scenes.length) available2.push("stars");
  if (l4.cap === "temp") available2.push("temp");
  const min = l4.minK ?? 2e3, max = l4.maxK ?? 6500;
  const pick = (kind) => {
    if (s6.action === kind) return;
    s6.action = kind;
    s6.value = { bulb: null, sun: 65, temp: Math.min(max, Math.max(min, 3e3)), stars: h5.scenes[0]?.id }[kind];
    h5.update();
  };
  const isTemp = s6.action === "temp", lo = isTemp ? min : 1, hi = isTemp ? max : 100;
  return b2`<fieldset>
    <legend>Action au début de la plage</legend>
    <div class="pg-choices">
      ${available2.map((a3) => b2`<button data-program-action=${a3} aria-pressed=${s6.action === a3}
        @click=${() => pick(a3)}>${icon3(actions[a3][1])}${actions[a3][0]}</button>`)}
    </div>
  </fieldset>
  ${s6.action === "stars" ? b2`
    <label>Scène
      <select aria-label="Scène" data-program-scene @change=${(e6) => {
    s6.value = e6.target.value;
    h5.update();
  }}>
        ${h5.scenes.some((x2) => x2.id === s6.value) ? A : b2`<option value="" selected disabled>Scène indisponible</option>`}
        ${h5.scenes.map((x2) => b2`<option value=${x2.id} .selected=${x2.id === s6.value}>${x2.name}</option>`)}
      </select>
    </label>
    <p>La scène peut agir sur plusieurs équipements. À la fin de la plage, seule cette lumière reçoit l’ordre d’extinction.</p>` : isTemp || s6.action === "sun" ? b2`
      <label>
        <span class="pg-row"><span>${isTemp ? "Température de couleur" : "Luminosité"}</span><b class="pg-highlight">${title(h5, s6)}</b></span>
        <input data-program-value type="range" min=${lo} max=${hi} step="1" .value=${String(s6.value)}
          aria-label=${isTemp ? "Température de couleur" : "Luminosité"} aria-valuetext=${title(h5, s6)}
          @input=${(e6) => {
    s6.value = e6.target.valueAsNumber;
    h5.update();
  }}>
        <small class="pg-row"><span>${isTemp ? "Chaud · " + lo + " K" : "1 %"}</span><span>${isTemp ? "Froid · " + hi + " K" : "100 %"}</span></small>
      </label>` : b2`<p>La lumière s’allumera avec son réglage habituel.</p>`}`;
}
function slotError(h5) {
  const { slot: s6, index } = h5.editor;
  for (const e6 of [s6.a, s6.b]) {
    if (e6.kind === "fixed" && !validMinute(e6.n)) return "Saisissez une heure entre 00:00 et 23:59.";
    if (e6.kind !== "fixed" && (!Number.isInteger(e6.n) || Math.abs(e6.n) > 360)) return "Choisissez un décalage de 0 à 360 minutes.";
  }
  return h5.check(s6, index);
}
function slotEditor(h5, issue) {
  const e6 = h5.editor, s6 = e6.slot, pair = bounds(h5, s6);
  const minutes = pair && pair[1] - pair[0];
  return b2`
    <div class="pg-summary" ?data-invalid=${!!issue} aria-live="polite">
      ${issue || b2`<strong>${label(h5, s6)}</strong>
        <p>${title(h5, s6)}${pair ? " · " + Math.floor(minutes / 60) + " h " + pad2(minutes % 60) : " · Soleil indisponible"}${!s6.enabled ? " · En pause" : ""}</p>`}
    </div>
    ${edgeField(h5, "a")}${edgeField(h5, "b")}
    <p>Lever ${solarTime(h5.sun?.rise)} · coucher ${solarTime(h5.sun?.set)}.
      Si la fin précède le début, elle passe au lendemain.</p>
    ${actionFields(h5)}
    <div>
      <label class="pg-check"><input type="checkbox" data-program-enabled .checked=${s6.enabled}
        @change=${(ev) => {
    s6.enabled = ev.target.checked;
    h5.update();
  }}>Activer cette plage</label>
      ${h5.light.active ? A : b2`<label class="pg-check"><input type="checkbox" data-program-activate
        .checked=${e6.activate} @change=${(ev) => {
    e6.activate = ev.target.checked;
    h5.update();
  }}>Activer la programmation de cette lumière</label>`}
    </div>`;
}
function copyEditor(h5, e6) {
  return b2`<p>Choisissez les profils à remplacer avec les plages du profil ${profiles2[h5.profile]}.
      La copie inclut les plages en pause.</p>
    ${profiles2.map((name, i7) => i7 === h5.profile ? A : b2`
      <label class="pg-check">
        <input data-program-destination=${keys[i7]} type="checkbox" .checked=${e6.targets.has(i7)}
          @change=${(ev) => {
    if (ev.target.checked) e6.targets.add(i7);
    else e6.targets.delete(i7);
    h5.update();
  }}>
        ${name}<small>${plural(h5.light.profiles[i7].length)}</small>
      </label>`)}`;
}
function editor(h5) {
  const e6 = h5.editor;
  const [heading, ok] = {
    slot: e6.index < 0 ? ["Ajouter une plage", "Ajouter"] : ["Modifier la plage", "Valider"],
    copy: ["Copier les plages", "Copier et remplacer"],
    delete: ["Supprimer la plage ?", "Supprimer"],
    restore: ["Rétablir les horaires d’origine ?", "Rétablir"],
    link: ["Ajouter une lumière", "Ajouter"]
  }[e6.kind];
  const slot2 = e6.kind === "slot", copy3 = e6.kind === "copy", link = e6.kind === "link";
  const error = slot2 ? slotError(h5) : copy3 && e6.targets.size ? h5.checkCopy?.([...e6.targets]) : "";
  const disabled = !!error || h5.saving || h5.reload || copy3 && !e6.targets.size || link && !h5.linkable.some((x2) => x2.id === e6.id);
  const apply = () => {
    if (disabled || h5.editor !== e6) return;
    const result = {
      slot: () => h5.put(e6.slot, e6.index, e6.activate),
      copy: () => h5.copy([...e6.targets]),
      delete: () => h5.remove(e6.index),
      restore: () => h5.restore(),
      link: () => h5.link(e6.id)
    }[e6.kind]();
    if (result !== false) cancelProgramEditor(h5);
  };
  return b2`<div class="pg-box">
    <div><h3 tabindex="-1" data-program-editor=${e6.kind}>${heading}</h3>
      <p>${link ? h5.rooms.find((x2) => x2.id === h5.roomId)?.name : h5.light.name + " · " + profiles2[h5.profile]}</p>
    </div>
    ${slot2 ? slotEditor(h5, error) : copy3 ? copyEditor(h5, e6) : link ? b2`
      <label>Lumière existante
        <select data-program-link-id @change=${(ev) => {
    e6.id = ev.target.value;
    h5.update();
  }}>
          <option value="" disabled .selected=${!e6.id}>Choisir une lumière</option>
          ${h5.linkable.map((l4) => b2`<option value=${l4.id} .selected=${l4.id === e6.id}>${l4.name}</option>`)}
        </select>
      </label>` : e6.kind === "delete" ? b2`<p>${label(h5, e6.slot)} · ${title(h5, e6.slot)}. Les autres profils resteront inchangés.</p>` : b2`<p>Les trois profils personnalisés de cette lumière seront remplacés par leurs horaires d’origine.
          ${h5.light.pair ? "Les deux lumières reprendront leur scène commune." : ""}</p>`}
    ${!slot2 && error ? b2`<div class="pg-alert" role="alert">${error}</div>` : A}
    <div class="pg-return">
      <button data-program-cancel @click=${() => cancelProgramEditor(h5)}>Annuler</button>
      <button data-program-accept class=${["delete", "restore"].includes(e6.kind) ? "pg-danger" : "pg-accept"}
        ?disabled=${disabled} @click=${apply}>${ok}</button>
    </div>
  </div>`;
}
function review(h5) {
  return b2`<div class="pg-main">
    <h3 data-program-review tabindex="-1">Confirmer les horaires</h3>
    <p>Ces changements s’appliqueront sur tous les écrans. Les heures passées ne seront pas rejouées.</p>
    ${h5.changes.some((l4) => l4.custom) ? b2`<p>Le programme individuel remplace la règle commune. La pause suspend aussi ses extinctions et laisse la lampe dans son état actuel.</p>` : A}
    ${h5.pairNotice ? b2`<div class="pg-alert">${h5.pairNotice}</div>` : A}
    ${h5.changes.map((l4) => b2`<div class="pg-box">
      <div class="pg-row"><h4>${l4.name}</h4>
        <b class="pg-highlight">${l4.active ? "Programmation active" : hasSlots2(l4) ? "En pause" : "Sans programme"}</b>
      </div>
      ${l4.profiles.map((list, i7) => b2`<div>
        <b>${profiles2[i7]}</b>
        ${list.length ? list.map((s6) => b2`<p>${source(s6.a)} → ${source(s6.b)}
          ${bounds(h5, s6)?.[1] >= 1440 ? " (+1 j)" : ""} · ${title(h5, s6)}${s6.enabled ? "" : " · En pause"}</p>`) : b2`<p>Aucune plage</p>`}
      </div>`)}
    </div>`)}
  </div>`;
}
function schedule(h5) {
  if (!h5.light) return b2`<div class="pg-empty">${icon3("lightbulb-outline")}
    <strong>Aucune lumière déclarée dans cette pièce.</strong>
    ${h5.linkable?.length ? b2`<p>Choisissez « Ajouter une lumière » pour préparer son programme.</p>` : A}
  </div>`;
  return b2`${selection(h5)}${preview2(h5)}
    <div class="pg-row">
      <h4>Créneaux <small>${h5.slots.length}</small></h4>
      <button data-program-add class="pg-add" ?disabled=${locked2(h5)}
        @click=${(e6) => edit(h5, e6, -1)}>${icon3("plus")}Ajouter une plage</button>
    </div>
    <div class="pg-slots">
      ${h5.slots.length ? h5.slots.map((s6, i7) => slotRow(h5, s6, i7)) : b2`<div class="pg-empty">
        ${icon3("calendar-clock")}<strong>Ce profil n’a pas encore de plage.</strong>
        <p>Choisissez une heure fixe, le lever ou le coucher du soleil.</p>
      </div>`}
    </div>
    ${h5.slots.length ? b2`<p>${h5.light.active ? "Extinction en fin de plage. Le repère +1 j indique le lendemain." : "Les plages sont conservées. Réactivez la programmation avec l’interrupteur de la lumière."}</p>` : A}
    ${h5.light.custom ? b2`<div><button data-program-restore ?disabled=${locked2(h5)}
      @click=${(e6) => openEditor(h5, e6, { kind: "restore" })}>${icon3("restore")}Rétablir les horaires d’origine</button></div>` : A}`;
}
function programBody(h5) {
  if (h5.confirming) return review(h5);
  return b2`<div class="pg-layout" ?data-editing=${!!h5.editor}>
    ${sidebar(h5)}
    <div class="pg-main">${h5.editor ? editor(h5) : schedule(h5)}</div>
  </div>`;
}
function programFooter(h5) {
  const issue = h5.saving || h5.editor ? "" : h5.issue();
  const status = h5.reload ? h5.message : issue || h5.message || (h5.editor ? "Les modifications restent dans le brouillon." : h5.changes.length ? "Modifications en attente sur " + h5.changes.length + " lumière" + (h5.changes.length > 1 ? "s" : "") + "." : "Horaires Home Assistant · tous les écrans");
  const reviewDraft = (ev) => {
    const dialog = ev.currentTarget.closest("dialog");
    const confirm = h5.confirming;
    h5.save();
    if (!confirm) focusAfter(h5, dialog, "[data-program-review]");
  };
  return b2`<p role="status" class=${h5.reload || issue ? "hour-error" : ""}>${status}</p>
    ${h5.editor ? A : b2`<div class="pref-buttons">
      <button data-hour-discard ?disabled=${h5.saving}
        @click=${() => h5.confirming ? h5.unconfirm() : h5.discard()}>
        ${h5.confirming ? "Retour" : h5.reload || !h5.changes.length ? "Recharger" : "Annuler"}
      </button>
      <button data-hour-save class="pg-accept"
        ?disabled=${!!issue || h5.saving || h5.reload || !h5.changes.length}
        @click=${reviewDraft}>${h5.saving ? "Enregistrement…" : h5.confirming ? "Confirmer" : "Enregistrer"}</button>
    </div>`}`;
}

// src/candidate/home-plan-preference-drawer.js
var scopes = {
  home: ["Maison", "home-outline"],
  room: ["Pièce", "sofa-outline"],
  light: ["Lumière", "lightbulb-outline"]
};
var modes = {
  detaille: "Détaillé",
  "arriere-plan": "Arrière-plan",
  "micro-barre": "Micro-barre",
  desactive: "Désactivé"
};
var icon4 = (name) => b2`<ha-icon icon=${"mdi:" + name} aria-hidden="true"></ha-icon>`;
function sample(mode, large = false) {
  const sky2 = mode === "detaille" || mode === "arriere-plan";
  return b2`<span aria-hidden="true" class="pref-art" data-style=${mode} ?data-large=${large}>
    ${sky2 ? b2`<span class="pref-sky">
      <svg viewBox="0 0 300 50" preserveAspectRatio="none">
        <path d="M92 49Q156 -31 220 49" stroke-dasharray="2 4" vector-effect="non-scaling-stroke" />
      </svg>
      ${large ? b2`${icon4("weather-night")}${icon4("white-balance-sunny")}${icon4("weather-night")}` : A}
    </span>` : A}
    ${large ? b2`<span class="pref-example">
      ${icon4("lightbulb-outline")}<b>Lampe</b><span>Allumée · Fin à 21 h</span>
    </span>` : A}
    ${mode !== "desactive" ? b2`<span class="pref-rail"><i></i></span>` : A}
    ${large && mode === "detaille" ? b2`<span class="pref-ticks">
      <span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span>
    </span>` : A}
  </span>`;
}
function options(items, selected) {
  return items.map(({ id, name }) => b2`<option value=${id} .selected=${selected === id}>${name}</option>`);
}
function controls(card, p4) {
  const single = p4.scope === "light";
  const lamp = single && p4.lights.find((item) => item.id === p4.lightId);
  const hasSelection = p4.scope === "home" || (single ? lamp : p4.rooms.length);
  return b2`
    ${p4.scope === "home" ? A : b2`<div class="pref-pickers">
      <select aria-label="Pièce à personnaliser" data-pref-room ?disabled=${!p4.rooms.length}
        @change=${(e6) => p4.select(p4.scope, e6.target.value)}>
        ${options(p4.rooms, p4.roomId)}
      </select>
      ${single ? b2`<select aria-label="Lumière à personnaliser" data-pref-light ?disabled=${!p4.lights.length}
        @change=${(e6) => p4.select("light", p4.roomId, e6.target.value)}>
        ${options(p4.lights, p4.lightId)}
      </select>` : A}
    </div>`}
    ${hasSelection ? b2`
      <div class="pref-line"><span>Exemple simulé</span><strong>${modes[p4.mode]}</strong></div>
      ${sample(p4.mode, true)}
      <section>
        <div class="pref-line">
          <h3>Style de frise</h3>
          <button data-pref-mode="inherit" data-pref-clear="timeline_mode"
            ?disabled=${!p4.local("timeline_mode")} @click=${() => p4.clear("timeline_mode")}>Style initial</button>
        </div>
        <div class="pref-choices" role="group" aria-label="Style de frise">
          ${Object.entries(modes).map(([key, label2]) => b2`
            <button data-pref-mode=${key} aria-pressed=${p4.mode === key}
              @click=${() => p4.set("timeline_mode", key)}>
              ${sample(key)}
              <span>${label2}${p4.mode === key ? icon4("check") : A}</span>
            </button>`)}
        </div>
        <p class="pref-source">${p4.source("timeline_mode")}</p>
        <p>${single ? lamp.programmed ? "Désactiver la frise conserve le programme et ses commandes." : "Aucun horaire connu. Ce style sera utilisé dès qu’un programme ou une échéance sera disponible." : "La frise apparaît uniquement pour les éclairages programmés ou avec une échéance connue. Les réglages plus précis restent prioritaires."}</p>
      </section>
      ${single ? A : layoutControls(card, p4)}
    ` : b2`<p>${single ? "Aucune lumière dans cette pièce." : "Aucune pièce disponible."}</p>`}
    <section>
      <button data-pref-reset @click=${() => p4.reset()}>${icon4("restore")}Réinitialiser au YAML</button>
      <p>Rétablit les valeurs d’origine pour la maison, les pièces et les lumières de ce navigateur. Enregistrer pour confirmer.</p>
    </section>
  `;
}
async function move(card, key, step, button) {
  const p4 = card._prefs, order = p4.order.slice(), from = order.indexOf(key), to = from + step;
  if (from < 0 || to < 0 || to >= order.length) return;
  const row = button.closest("li");
  [order[from], order[to]] = [order[to], order[from]];
  p4.set("section_order", order);
  await card.updateComplete;
  if (row?.isConnected) (button.disabled ? row.querySelector("button:enabled") : button)?.focus();
}
function layoutControls(card, p4) {
  const clear = (key, label2) => p4.local(key) ? b2`<button data-pref-clear=${key} aria-label=${label2}
    @click=${() => p4.clear(key)}>Rétablir</button>` : A;
  return b2`
    <section>
      <div class="pref-line">
        <div><h3>Mode compact</h3><span class="pref-source">${p4.source("compact_controls")}</span></div>
        ${clear("compact_controls", "Rétablir le mode compact")}
        <button data-pref-compact aria-label="Mode compact" role="switch" aria-checked=${p4.compact}
          @click=${() => p4.set("compact_controls", !p4.compact)}><span></span></button>
      </div>
      <p>${p4.compact ? "Les commandes occupent moins de hauteur." : "Les commandes sont plus espacées."}</p>
    </section>
    <section>
      <div class="pref-line">
        <div><h3>Ordre des sections</h3><span class="pref-source">${p4.source("section_order")}</span></div>
        ${clear("section_order", "Rétablir l’ordre des sections")}
      </div>
      <ol aria-label="Ordre des sections">
        ${c4(p4.order, (k2) => k2, (key, index) => b2`<li>
          <span aria-hidden="true">${index + 1}</span><b>${sectionLabels[key]}</b>
          ${[-1, 1].map((step) => b2`<button data-pref-move=${key} data-dir=${step}
            aria-label=${(step < 0 ? "Monter · " : "Descendre · ") + sectionLabels[key]}
            ?disabled=${index + step < 0 || index + step >= p4.order.length}
            @click=${(e6) => move(card, key, step, e6.currentTarget)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${step < 0 ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7"}/></svg>
          </button>`)}
        </li>`)}
      </ol>
      <p>Seules les sections qui ont du contenu apparaissent dans la pièce.</p>
    </section>
  `;
}
function yaml(p4) {
  return b2`
    <h3>Aperçu YAML</h3>
    <p>Extrait des préférences en cours à intégrer aux réglages existants. La copie et l’enregistrement local préservent le YAML d’origine.</p>
    <textarea data-pref-code rows="12" aria-label="YAML des préférences" readonly
      spellcheck="false" .value=${p4.yaml}></textarea>
    <button data-pref-copy @click=${() => p4.copy()}>${icon4("content-copy")}Copier le YAML</button>
  `;
}
function containKeys(event) {
  event.stopPropagation();
  if (event.key !== "Tab") return;
  const dialog = event.currentTarget;
  const entries = dialog.querySelectorAll("button:enabled, select:enabled, input:enabled, textarea");
  const first = entries[0], last2 = entries[entries.length - 1];
  if (event.target === (event.shiftKey ? first : last2)) {
    event.preventDefault();
    (event.shiftKey ? last2 : first).focus();
  }
}
function preferenceDrawer(card) {
  const p4 = card._prefs;
  if (!p4) return A;
  const h5 = p4.hours;
  const canEdit = card.hass?.user?.is_admin && (!h5 || h5.active);
  const universal = !!card._state(REGISTER);
  const programs = h5 instanceof ProgramDraft;
  const cancel = () => {
    if (programs && h5.editor) return cancelProgramEditor(h5);
    if (!h5?.saving) p4.cancel();
  };
  p4.openSharedHours = () => {
    p4.hours = new HoursDraft(p4);
    card.requestUpdate();
  };
  const changeView = (event, apply) => {
    const body = event.currentTarget.closest("dialog").querySelector(".pref-body");
    apply();
    body.scrollTop = 0;
  };
  return b2`
    <dialog class=${programs ? "hp-pref hp-program" : "hp-pref"} aria-label="Préférences" @keydown=${containKeys}
      @cancel=${(e6) => {
    e6.preventDefault();
    e6.stopPropagation();
    cancel();
  }}
      @click=${(e6) => {
    e6.stopPropagation();
    if (e6.target !== e6.currentTarget) return;
    const rect = e6.currentTarget.getBoundingClientRect();
    if (e6.clientX < rect.left || e6.clientX > rect.right || e6.clientY < rect.top || e6.clientY > rect.bottom) cancel();
  }}>
      <div class="pref-head">
        <div class="pref-top">
          <h2>${icon4("cog-outline")}${h5 ? "Horaires" : "Préférences"}</h2>
          ${!p4.showYaml && canEdit && (universal || hourTargets(p4).length) ? b2`
            <button data-pref-hours aria-pressed=${!!h5} ?disabled=${!!(h5?.saving || h5?.changes.length || h5?.extra || h5?.editor)}
              @click=${(e6) => changeView(e6, () => {
    p4.hours = universal && !programs ? new ProgramDraft(p4) : h5 ? null : new HoursDraft(p4);
    card.requestUpdate();
  })}>${icon4(h5 ? "tune" : "clock-outline")}${h5 ? universal && !programs ? "Par lumière" : "Affichage" : "Horaires"}</button>` : A}
          ${h5 ? A : b2`<button data-pref-yaml aria-pressed=${p4.showYaml} @click=${(e6) => changeView(e6, () => p4.toggleYaml())}>
            ${p4.showYaml ? "Retour" : "YAML"}
          </button>`}
          <button data-pref-close aria-label="Fermer sans enregistrer" ?disabled=${!!h5?.saving} @click=${cancel} autofocus>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14m0-14L5 19"/></svg>
          </button>
        </div>
        ${p4.showYaml || h5 ? A : b2`<nav aria-label="Portée des préférences">
          ${Object.entries(scopes).map(([key, [label2, symbol]]) => b2`
            <button data-pref-scope=${key} aria-pressed=${p4.scope === key} @click=${(e6) => changeView(e6, () => p4.select(key))}>
              ${icon4(symbol)}${label2}
            </button>`)}
        </nav>`}
      </div>
      <div class="pref-body">${h5 ? canEdit ? programs ? programBody(h5) : hoursBody(h5) : "Session terminée." : p4.showYaml ? yaml(p4) : controls(card, p4)}</div>
      <div class="pref-foot">
        ${h5 ? canEdit ? programs ? programFooter(h5) : hoursFooter(h5) : A : b2`
        <div class="pref-buttons">
          <button data-pref-cancel @click=${() => p4.cancel()}>Annuler</button>
          <button data-pref-save @click=${() => p4.save()}>${icon4("check")}Enregistrer</button>
        </div>
        <p role="status">${p4.message || "Préférences propres à ce navigateur."}</p>
        `}
      </div>
    </dialog>
  `;
}

// src/candidate/home-plan-preferences.js
var MODES = ["detaille", "arriere-plan", "micro-barre", "desactive"];
var MODE = "timeline_mode";
var COMPACT = "compact_controls";
var ORDER = "section_order";
var fields2 = [MODE, COMPACT, ORDER];
var record = (x2) => !!x2 && typeof x2 === "object" && !Array.isArray(x2);
var valid2 = (key, value) => key === MODE ? MODES.includes(value) : key === COMPACT ? typeof value === "boolean" : key === ORDER && Array.isArray(value) && value.every((k2) => typeof k2 === "string" && Object.hasOwn(sectionLabels, k2));
function validatePreferences(target, kind) {
  if (kind === "home" && target.preferences_id !== void 0 && (typeof target.preferences_id !== "string" || !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,79}$/.test(target.preferences_id))) {
    throw Error("Identifiant de préférences invalide.");
  }
  for (const key of kind === "light" ? [MODE] : fields2) {
    if (target[key] === void 0) continue;
    if (!valid2(key, target[key])) throw Error(key === ORDER ? "section_order doit être une liste de blocs parmi " + Object.keys(sectionLabels).join(", ") + "." : key === MODE ? "timeline_mode doit valoir " + MODES.join(", ") + "." : "Mode compact invalide.");
    if (key === ORDER) target[key] = [...new Set(target[key])];
  }
  if (kind === "room" && target.light_timeline_modes !== void 0) {
    const map = target.light_timeline_modes;
    if (!record(map) || Object.entries(map).some(([id, mode]) => !/^light\.[a-z0-9_]+$/.test(id) || !valid2(MODE, mode)))
      throw Error("light_timeline_modes attend des lumières et des styles valides.");
  }
}
var roomKey = (cfg, room, id) => JSON.stringify([cfg.floor || cfg.level_name || cfg._levelId || "primary", room.id, ...id ? [id] : []]);
var empty = () => ({ home: {}, rooms: {}, lights: {} });
var filter = (data, light = false) => Object.fromEntries((light ? [MODE] : fields2).filter((key) => valid2(key, data?.[key])).map((key) => [key, data[key]]));
var LIMIT = 131072;
function parse(raw) {
  const value = empty();
  if (!raw || raw.length > LIMIT) return value;
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return value;
  }
  value.home = filter(input?.home);
  for (const group of ["rooms", "lights"]) {
    if (!record(input?.[group])) continue;
    for (const [key, data] of Object.entries(input[group])) {
      if (!key.startsWith("[") || !key.endsWith("]") || key.length > 1024) continue;
      const clean = filter(data, group === "lights");
      if (Object.keys(clean).length) value[group][key] = clean;
    }
  }
  return value;
}
var updates = new EventTarget();
var temporary = /* @__PURE__ */ new Map();
var PreferenceStore = class {
  data = empty();
  volatile = false;
  constructor(host) {
    this.host = host;
  }
  connect() {
    updates.addEventListener("change", this.changed);
    window.addEventListener("storage", this.changed);
    this.sync(true);
  }
  disconnect() {
    if (this.pending) temporary.delete(this.key);
    updates.removeEventListener("change", this.changed);
    window.removeEventListener("storage", this.changed);
  }
  changed = (e6) => {
    const key = e6.type === "storage" ? e6.key : e6.detail;
    if (key !== null && key !== this.key) return;
    if (e6.type === "storage") temporary.delete(this.key);
    this.sync(true);
    this.host.requestUpdate();
  };
  sync(reload = false) {
    const owner = this.host.hass?.user?.id;
    const group = this.host._rootConfig?.preferences_id || "default";
    const key = "home-plan-card:prefs:v1:" + (owner ? encodeURIComponent(owner) : "~pending-" + this.host._instance) + ":" + encodeURIComponent(group);
    if (!reload && key === this.key) return;
    if (this.key !== key && this.host._prefs) this.host._finishPreferences();
    if (this.pending && this.key !== key) temporary.delete(this.key);
    this.pending = !owner;
    this.key = key;
    this.volatile = !owner || temporary.has(key);
    let raw = temporary.get(key);
    if (!this.volatile) try {
      raw = window.localStorage.getItem(key);
    } catch {
      this.volatile = true;
    }
    this.data = parse(raw);
  }
  save(next) {
    const raw = JSON.stringify(next);
    if (raw.length > LIMIT) throw Error("Trop de préférences. Réduisez le nombre de réglages.");
    const clear = !Object.values(next).some((group) => Object.keys(group).length);
    if (!this.host.hass?.user?.id) temporary.set(this.key, raw);
    else try {
      if (clear) window.localStorage.removeItem(this.key);
      else window.localStorage.setItem(this.key, raw);
      temporary.delete(this.key);
    } catch {
      temporary.set(this.key, raw);
    }
    this.data = next;
    this.volatile = temporary.has(this.key);
    updates.dispatchEvent(new CustomEvent("change", { detail: this.key }));
  }
};
function displayRoom(cfg, room, data) {
  const override = data.rooms[roomKey(cfg, room)];
  const compact = override?.[COMPACT] ?? room[COMPACT] ?? data.home[COMPACT] ?? cfg[COMPACT];
  const order = override?.[ORDER] ?? room[ORDER] ?? data.home[ORDER] ?? cfg[ORDER];
  const modern = room[COMPACT] === true || cfg[COMPACT] !== void 0 || compact === true;
  return { ...room, compact_controls: modern, _spacious: modern && compact === false, section_order: order };
}
function modeFor(cfg, room, id, marker, data) {
  if (!marker?.individual && !marker?.schedule && !marker?.off_deadline_entity && !room.light_programs?.[id]) return "desactive";
  return data.lights[roomKey(cfg, room, id)]?.[MODE] ?? marker?.[MODE] ?? room.light_timeline_modes?.[id] ?? data.rooms[roomKey(cfg, room)]?.[MODE] ?? room[MODE] ?? data.home[MODE] ?? cfg[MODE] ?? "arriere-plan";
}
function optionsAt(scope, data, cfg, room, id, marker) {
  const levels2 = [];
  if (scope === "light" && id) {
    levels2.push(
      [data.lights[roomKey(cfg, room, id)], "Local · Lumière"],
      [{ [MODE]: marker?.[MODE] ?? room.light_timeline_modes?.[id] }, "YAML · Lumière"]
    );
  }
  if (scope !== "home" && room) {
    levels2.push([data.rooms[roomKey(cfg, room)], "Local · Pièce"], [room, "YAML · Pièce"]);
  }
  levels2.push(
    [data.home, "Local · Maison"],
    [cfg, "YAML · Maison"],
    [{ [MODE]: "arriere-plan", [COMPACT]: false, [ORDER]: [] }, "Défaut"]
  );
  return (key) => levels2.find(([o9]) => valid2(key, o9?.[key]));
}
function fragment(card, rooms, data) {
  const cfg = card._config, markers = card._markers();
  const lines = [
    "# Affichage à fusionner par identifiant dans la carte existante.",
    "# Conserver les autres propriétés, entités, commandes et horaires."
  ];
  function emit(options2, space) {
    for (const key of fields2) if (valid2(key, options2[key])) {
      const v3 = options2[key];
      lines.push(space + key + ": " + (Array.isArray(v3) ? "[" + v3.join(", ") + "]" : v3));
    }
  }
  if (cfg.preferences_id) lines.push("preferences_id: " + JSON.stringify(cfg.preferences_id));
  emit({ [MODE]: "arriere-plan", ...filter(cfg), ...data.home }, "");
  const nested = card._level !== "primary";
  const pad3 = nested ? "    " : "";
  const start = lines.length;
  const markerLines = [];
  for (const r6 of rooms) {
    const options2 = { ...filter(r6), ...data.rooms[roomKey(cfg, r6)] };
    const manual = { ...r6.light_timeline_modes };
    const ids = /* @__PURE__ */ new Set([...card._lights(r6), ...markers.filter((m3) => m3.room === r6.id && m3.entity?.startsWith("light.")).map((m3) => m3.entity)]);
    for (const id of ids) {
      const m3 = markers.find((m4) => m4.room === r6.id && m4.entity === id && !m4.notification_only);
      const mode = data.lights[roomKey(cfg, r6, id)]?.[MODE] ?? m3?.[MODE];
      if (!valid2(MODE, mode)) continue;
      if (m3?.id) markerLines.push(pad3 + "  - id: " + JSON.stringify(m3.id), pad3 + "    timeline_mode: " + mode);
      else manual[id] = mode;
    }
    const pairs = Object.entries(manual).filter(([id, m3]) => /^light\.[a-z0-9_]+$/.test(id) && valid2(MODE, m3));
    if (!Object.keys(options2).length && !pairs.length) continue;
    if (lines.length === start) lines.push(pad3 + "rooms:");
    lines.push(pad3 + "  - id: " + JSON.stringify(r6.id));
    emit(options2, pad3 + "    ");
    if (pairs.length) {
      lines.push(pad3 + "    light_timeline_modes:");
      for (const [id, m3] of pairs) lines.push(pad3 + "      " + id + ": " + m3);
    }
  }
  if (markerLines.length) lines.push(pad3 + "markers:", ...markerLines);
  if (nested && lines.length > start) lines.splice(start, 0, "levels:", "  - id: " + JSON.stringify(card._level));
  return lines.join("\n") + "\n";
}
var PreferenceDraft = class {
  showYaml = false;
  message = "";
  constructor(card, initial) {
    this.card = card;
    this.cfg = card._config;
    this.rooms = card._baseRooms().filter((r6) => !this.cfg.room_only || r6.id === initial.id);
    this.baseline = JSON.stringify(card._preferenceStore.data);
    this.data = JSON.parse(this.baseline);
    if (card._preferenceStore.volatile) this.message = "Stockage bloqué. Modifications temporaires sur cette page.";
    this.select("room", initial.id);
  }
  select(scope, roomId = this.roomId, lightId = this.lightId) {
    this.room = this.rooms.find((r6) => r6.id === roomId) || this.rooms[0];
    this.roomId = this.room.id;
    const byId = new Map(this.card._markers().filter((m3) => m3.room === this.roomId && !m3.notification_only).map((m3) => [m3.entity, m3]));
    this.lights = this.card._lights(this.room).map((id) => {
      const m3 = byId.get(id);
      return { id, name: m3?.name || this.card._name(id), programmed: !!(m3?.schedule || m3?.off_deadline_entity || this.room.light_programs?.[id] || hasOverride(this.card, id)) };
    });
    this.lightId = this.lights.find((l4) => l4.id === lightId)?.id || this.lights[0]?.id;
    this.marker = byId.get(this.lightId);
    this.scope = scope;
    this.showYaml = false;
    this.card.requestUpdate();
  }
  lookup(key) {
    return optionsAt(this.scope, this.data, this.cfg, this.room, this.lightId, this.marker)(key);
  }
  get mode() {
    return this.lookup(MODE)[0][MODE];
  }
  get compact() {
    return this.lookup(COMPACT)[0][COMPACT];
  }
  get order() {
    return sectionOrder(this.lookup(ORDER)[0][ORDER]);
  }
  source(key) {
    return this.lookup(key)[1];
  }
  get yaml() {
    return fragment(this.card, this.rooms, this.data);
  }
  get slot() {
    if (this.scope === "home") return [this.data, "home"];
    const light = this.scope === "light";
    return [light ? this.data.lights : this.data.rooms, roomKey(this.cfg, this.room, light ? this.lightId : null)];
  }
  local(key) {
    const [group, id] = this.slot;
    return Object.hasOwn(group[id] || {}, key);
  }
  set(key, value) {
    if (!fields2.includes(key) || !valid2(key, value) || this.scope === "light" && key !== MODE) return;
    const [group, id] = this.slot;
    group[id] = { ...group[id], [key]: value };
    this.card.requestUpdate();
  }
  clear(key) {
    if (!fields2.includes(key)) return;
    const [group, id] = this.slot;
    if (group[id]) {
      delete group[id][key];
      if (this.scope !== "home" && !Object.keys(group[id]).length) delete group[id];
    }
    this.card.requestUpdate();
  }
  reset() {
    this.data = empty();
    this.message = "Référence YAML rétablie pour ce plan. Enregistrez pour effacer les réglages locaux.";
    this.card.requestUpdate();
  }
  toggleYaml() {
    this.showYaml = !this.showYaml;
    this.card.requestUpdate();
  }
  async copy() {
    try {
      await navigator.clipboard.writeText(this.yaml);
      this.message = "YAML copié.";
    } catch {
      this.card.renderRoot.querySelector("[data-pref-code]")?.select();
      this.message = "Copie automatique indisponible. Copiez le texte sélectionné.";
    }
    this.card.requestUpdate();
  }
  cancel() {
    this.card._finishPreferences();
  }
  save() {
    const store = this.card._preferenceStore;
    if (this.card._prefs !== this) return;
    store.sync(true);
    if (this.card._prefs !== this) return;
    if (this.baseline !== JSON.stringify(store.data)) {
      this.message = "Préférences modifiées ailleurs. Fermez puis rouvrez le panneau.";
      this.card.requestUpdate();
      return;
    }
    try {
      store.save(this.data);
    } catch (e6) {
      this.message = e6.message;
      this.card.requestUpdate();
      return;
    }
    this.card._finishPreferences(store.volatile ? "Stockage bloqué · réglages temporaires sur cette page" : "Préférences enregistrées");
  }
};

// src/candidate/home-plan-card.css
var home_plan_card_default = '\n    :host { display:block; color-scheme:light; } :host([dark]) {color-scheme:dark;}\n    .hpf-home {\n      --hp-paper: light-dark(#fbfbfc,#1d2026); --hp-ink: light-dark(#20242b,#f4f5f8);\n      --hp-secondary: light-dark(#626b76,#aab2bf); --hp-line: light-dark(#e7e9ee,#353b46);\n      --hp-soft: light-dark(#f0f2f6,#2b303a); --hp-blue: light-dark(#2673e7,#74adff);\n      --hp-selected: light-dark(#e2ecff,#273e5b); --hp-warm: light-dark(#fff0c8,#55472c);\n      --hp-amber: light-dark(#926000,#f9cc6e); --hp-orange: light-dark(#b8561c,#ffb187);\n      --hp-alert-bg: light-dark(#fff1e7,#473428); --hp-floor: light-dark(#efede6,#30353c);\n      --hp-wall: light-dark(#bcbdb8,#68727e); --hp-furniture: light-dark(#dedbd2,#424a55);\n      --hp-furniture-line: light-dark(#c7c4bb,#5a6572); --hp-water: light-dark(#9fd0d8,#346472);\n      --hp-glass: light-dark(#c4dce5,#5b7b8d); --hp-good: light-dark(#367258,#89c6aa);\n      position: relative; max-width: 680px; margin: 0 auto; overflow: hidden; isolation: isolate;\n      background: var(--hp-paper); color: var(--hp-ink); border-radius: 26px;\n      box-shadow: 0 8px 34px light-dark(#202b4212,#00000026);\n      font-family: -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; font-size: 14px;\n      -webkit-tap-highlight-color: transparent;\n    }\n    .hpf-home * { box-sizing: border-box; }\n    button, input { font: inherit; }\n    button { color: inherit; }\n    button:disabled { opacity: .5; }\n    .hpf-head { padding: 21px 22px 13px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }\n    .hpf-heading { display: flex; align-items: center; gap: 11px; }\n    .hpf-home-mark { display: grid; place-items: center; width: 39px; height: 39px; border-radius: 13px; color: var(--hp-blue); background: var(--hp-selected); }\n    .hpf-home-mark svg { width: 21px; height: 21px; }\n    h2 { margin: 0; font-size: 21px; line-height: 1.2; font-weight: 650; letter-spacing: -.5px; }\n    .hpf-floor-name { display: block; margin-top: 4px; font-size: 12px; color: var(--hp-secondary); }\n    .hpf-preview-mark { margin-right: 4px; font-size: 11px; color: var(--hp-secondary); white-space: nowrap; }\n    .hpf-tools { display: flex; align-items: center; justify-content: space-between; gap: 6px 10px; flex-wrap: wrap; padding: 0 22px 8px; }\n    .hpf-glance { display: flex; align-items: center; gap: 6px; min-width: 0; flex-wrap: nowrap; }\n    .hpf-glance button { display: inline-flex; align-items: center; gap: 5px; min-height: 40px; border: 0; border-radius: 12px; background: transparent; padding: 4px 7px; font-size: 12px; white-space: nowrap; }\n    .hpf-glance button:first-child { margin-left: -7px; }\n    .hpf-glance svg { width: 15px; height: 15px; }\n    .hpf-glance button[data-light-count] { color: var(--hp-amber); }\n    .hpf-glance button[data-open-count] { color: var(--hp-orange); }\n    .hpf-glance button[aria-pressed="true"] { background: var(--hp-soft); }\n    .hpf-view { display: flex; padding: 3px; margin-left: auto; border-radius: 11px; background: var(--hp-soft); }\n    .hpf-view button { display: flex; align-items: center; justify-content: center; min-width: 44px; min-height: 35px; padding: 5px 9px; border: 0; border-radius: 8px; background: transparent; color: var(--hp-secondary); font-size: 12px; }\n    .hpf-view button svg { width: 17px; height: 17px; }\n    .hpf-view button[aria-pressed="true"] { background: var(--hp-paper); color: var(--hp-ink); box-shadow: 0 1px 4px #00000013; }\n    .hpf-map { position: relative; margin: 0 auto; width: calc(100% - 24px); max-width: 560px; aspect-ratio: 1000 / 660; }\n    .hpf-aperture-layer { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; overflow: visible; pointer-events: none; }\n    .hpf-aperture-layer [data-map-aperture] { pointer-events: stroke; }\n    .hpf-drawing { display: block; width: 100%; height: 100%; overflow: visible; }\n    .hpf-room-floor { fill: var(--hp-floor); transition: fill .2s; }\n    .hpf-room-floor.is-lit { fill: var(--hp-warm); }\n    .hpf-room-floor.is-selected { fill: var(--hp-selected); }\n    .hpf-room-floor.is-muted { opacity: .28; }\n    .hpf-drawing .wall { fill: none; stroke: var(--hp-wall); stroke-width: 7; stroke-linecap: square; stroke-linejoin: miter; }\n    .hpf-drawing .inner-wall { fill: none; stroke: var(--hp-wall); stroke-width: 5; }\n    .hpf-drawing .thin { fill: none; stroke: var(--hp-glass); stroke-width: 1.6; opacity: .55; }\n    .hpf-drawing .door { fill: none; stroke: var(--hp-wall); stroke-width: 2.6; opacity: .75; }\n    .hpf-drawing .window { fill: none; stroke: var(--hp-glass); stroke-width: 5; }\n    .hpf-drawing .furniture { fill: var(--hp-furniture); stroke: var(--hp-furniture-line); stroke-width: 1.6; }\n    .hpf-drawing .furniture-line, .hpf-drawing .stairs { fill: none; stroke: var(--hp-furniture-line); stroke-width: 2; }\n    .hpf-drawing .plant { fill: none; stroke: var(--hp-good); stroke-width: 2; opacity: .4; }\n    .hpf-drawing .pool { fill: var(--hp-water); stroke: var(--hp-glass); stroke-width: 2; }\n    .hpf-drawing .pool-line { fill: none; stroke: var(--hp-paper); stroke-width: 2; opacity: .38; }\n    .hpf-drawing .trace-wall { fill: var(--hp-wall); }\n    .hpf-drawing .trace-door { fill: var(--hp-good); opacity: .7; }\n    .hpf-drawing .trace-window { fill: var(--hp-glass); }\n    .hpf-drawing .trace-stair { fill: var(--hp-furniture); }\n    .hpf-drawing .terrace { fill: var(--hp-soft); opacity: .7; }\n    .hpf-modebar { display: grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap: 3px; margin: 2px 16px 8px; padding: 3px; border-radius: 14px; background: var(--hp-soft); }\n    .hpf-modebar button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-width: 0; min-height: 49px; padding: 6px 1px; border: 0; border-radius: 11px; background: transparent; color: var(--hp-secondary); font-size: 11px; }\n    .hpf-modebar svg { width: 19px; height: 19px; }\n    .hpf-modebar button[aria-pressed="true"] { background: var(--hp-paper); color: var(--hp-ink); box-shadow: 0 1px 4px light-dark(#00000012,#00000026); }\n    .hpf-mode-short { display: none; }\n    .hpf-aperture-layer .aperture-line { fill: none; stroke: var(--hp-glass); stroke-width: 6; stroke-linecap: butt; }\n    .hpf-aperture-layer .aperture-halo { fill: none; stroke: var(--hp-orange); stroke-width: 20; opacity: .18; }\n    .hpf-aperture-layer .aperture-line.is-open, .hpf-aperture-layer .aperture-leaf { stroke: var(--hp-orange); }\n    .hpf-aperture-layer .aperture-leaf { fill: none; stroke-width: 4; }\n    .hpf-aperture-layer .shutter-track { fill: none; stroke: var(--hp-glass); stroke-width: 12; opacity: .5; }\n    .hpf-aperture-layer .shutter-fill { fill: none; stroke: var(--hp-blue); stroke-width: 12; }\n    .hpf-aperture-layer .aperture-leader { fill: none; stroke: var(--hp-blue); stroke-width: 1.4; opacity: .55; }\n    .hpf-aperture { position: absolute; z-index: 3; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; padding: 0; transform: translate(-50%,-50%); border: 0; border-radius: 12px; background: transparent; }\n    .hpf-aperture-mark { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-width: 22px; min-height: 23px; padding: 3px 5px; border-radius: 7px; background: var(--hp-paper); color: var(--hp-blue); box-shadow: 0 1px 5px light-dark(#1d2a4525,#00000055); font-size: 11px; font-variant-numeric: tabular-nums; }\n    .hpf-aperture-mark svg { width: 14px; height: 14px; }\n    .hpf-aperture.is-open:not(.has-cover) .hpf-aperture-mark { color: var(--hp-orange); background: var(--hp-alert-bg); }\n    .hpf-aperture:not(.show-value) .hpf-aperture-mark > span { display: none; }\n    .hpf-aperture.is-muted { opacity: .32; }\n    .hpf-map-legend { min-height: 30px; padding: 3px 17px 9px; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px 14px; font-size: 11px; color: var(--hp-secondary); }\n    .hpf-map-legend span { display: inline-flex; gap: 5px; align-items: center; }\n    .hpf-map-legend svg { width: 13px; height: 13px; }\n    .hpf-map-legend .opening-key { color: var(--hp-orange); }\n    .hpf-map-legend .cover-key { color: var(--hp-blue); }\n    .hpf-room-tile .hpf-tile-cover { color: var(--hp-blue); }\n    .hpf-photo-style { position: absolute; left: 9px; bottom: 9px; border: 0; border-radius: 9px; min-height: 34px; padding: 5px 10px; background: var(--hp-paper); color: var(--hp-ink); font-size: 11px; }\n    .hpf-cover-state { font-size: 12px; margin-left: auto; color: var(--hp-blue); font-variant-numeric: tabular-nums; }\n    .hpf-quick-room { display: flex; align-items: center; justify-content: center; gap: 7px; border: 0; background: transparent; padding: 10px; min-height: 44px; width: 100%; color: var(--hp-blue); font-size: 12px; }\n    .hpf-quick-room svg { width: 15px; height: 15px; }\n    .hpf-photo-shortcut { position: absolute; display: flex; flex-direction: column; padding: 0; overflow: hidden; border: 1px solid var(--hp-line); border-radius: 16px; background: var(--hp-paper); text-align: left; }\n    .hpf-photo-shortcut img { width: 100%; flex: 1 1 0; min-height: 0; object-fit: cover; }\n    .hpf-photo-caption { display: flex; align-items: center; justify-content: space-between; gap: 4px; width: 100%; padding: 9px 10px; font-size: 12px; font-weight: 600; }\n    .hpf-photo-caption svg { flex: 0 0 auto; width: 14px; height: 14px; }\n    .hpf-room-photo { position: relative; height: 160px; margin: 0 0 14px; overflow: hidden; border-radius: 15px; background: var(--hp-soft); }\n    .hpf-room-photo img { width: 100%; height: 100%; object-fit: cover; }\n    .hpf-photo-next { position: absolute; right: 9px; bottom: 9px; min-width: 44px; min-height: 36px; border: 0; border-radius: 10px; background: #15202dcc; color: #fff; padding: 6px 10px; font-size: 12px; }\n    .hpf-zone { position: absolute; margin: 0; border: 0; padding: 0; background: transparent; overflow: visible; border-radius: 4px; }\n    .hpf-zone.is-muted { opacity: .36; }\n    .hpf-room-name { position: absolute; display: flex; align-items: center; flex-direction: column; gap: 3px; transform: translate(-50%,-50%); white-space: nowrap; pointer-events: none; }\n    .hpf-room-name strong { font-size: clamp(11px,1.8vw,14px); line-height: 1.15; font-weight: 620; letter-spacing: -.2px; text-shadow: 0 1px 8px var(--hp-floor); }\n    .hpf-room-name small { font-size: 11px; line-height: 1.1; color: var(--hp-secondary); }\n    .hpf-name-micro { display: none; }\n    .hpf-zone.has-opening strong, .hpf-zone.has-opening small { color: var(--hp-orange); }\n    .hpf-zone[aria-pressed="true"] strong { color: var(--hp-blue); }\n    .hpf-room-name .hpf-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--hp-amber); }\n    .hpf-room-alert { display: inline-grid; place-items: center; margin-left: 3px; width: 12px; height: 12px; font-size: 10px; color: var(--hp-paper); background: var(--hp-orange); border-radius: 50%; text-shadow: none; vertical-align: 1px; }\n    .hpf-room-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 10px; padding: 9px 20px 18px; }\n    .hpf-room-grid[hidden], [hidden] { display: none !important; }\n    .hpf-room-tile { min-width: 0; padding: 15px; min-height: 99px; text-align: left; border: 0; border-radius: 17px; background: var(--hp-soft); }\n    .hpf-room-tile svg { display: block; width: 20px; height: 20px; margin-bottom: 10px; color: var(--hp-secondary); }\n    .hpf-room-tile strong { display: block; font-size: 13px; font-weight: 600; }\n    .hpf-room-tile small { display: block; margin-top: 4px; font-size: 11px; color: var(--hp-secondary); }\n    .hpf-room-tile.is-lit { background: var(--hp-warm); }\n    .hpf-room-tile.has-opening { background: var(--hp-alert-bg); }\n    .hpf-room-tile.has-opening small { color: var(--hp-orange); }\n    .hpf-footer { display: flex; align-items: center; gap: 8px; padding: 12px 21px 17px; border-top: 1px solid var(--hp-line); }\n    .hpf-footer > svg { flex: 0 0 auto; width: 16px; height: 16px; color: var(--hp-orange); }\n    .hpf-footer-copy { font-size: 12px; min-width: 0; flex: 1; color: var(--hp-secondary); }\n    .hpf-footer button { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; flex: 0 0 auto; border: 0; padding: 6px 0 6px 9px; background: transparent; color: var(--hp-ink); font-size: 12px; font-weight: 600; }\n    .hpf-footer button svg { width: 14px; height: 14px; }\n    .hpf-sheet { position: absolute; z-index: 5; inset: auto 0 0; margin: 0; width: 100%; max-width: none; max-height: 100%; padding: 18px 22px 21px; border: 1px solid var(--hp-line); border-bottom: 0; border-radius: 23px 23px 0 0; background: var(--hp-paper); color: var(--hp-ink); box-shadow: 0 -15px 50px #00000022; overflow-y: auto; }\n    .hpf-sheet::backdrop { background: transparent; }\n    .hpf-sheet-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }\n    .hpf-sheet h3 { margin: 0; font-size: 20px; font-weight: 650; letter-spacing: -.4px; }\n    .hpf-sheet-sub { display: block; margin-top: 4px; font-size: 12px; color: var(--hp-secondary); }\n    .hpf-close { display: grid; place-items: center; width: 44px; height: 44px; flex: 0 0 auto; border: 0; border-radius: 50%; background: var(--hp-soft); }\n    .hpf-close svg { width: 18px; height: 18px; }\n    .hpf-device-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; }\n    .hpf-device { display: flex; align-items: center; gap: 11px; min-height: 68px; border: 0; border-radius: 16px; background: var(--hp-soft); padding: 13px 14px; text-align: left; }\n    .hpf-device > svg { width: 23px; height: 23px; flex: 0 0 auto; }\n    .hpf-device.is-lit { background: var(--hp-warm); color: var(--hp-amber); }\n    .hpf-device strong { display: block; font-size: 13px; font-weight: 600; }\n    .hpf-device small { display: block; margin-top: 4px; font-size: 12px; }\n    .hpf-device .hpf-light-status { overflow-wrap: anywhere; line-height: 1.3; text-wrap: pretty; }\n    .hpf-cover { margin-top: 10px; padding: 13px 15px; border-radius: 16px; background: var(--hp-soft); }\n    .hpf-cover-caption { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; }\n    .hpf-cover-caption svg { width: 17px; height: 17px; }\n    .hpf-cover-caption output { margin-left: auto; font-weight: 500; font-variant-numeric: tabular-nums; }\n    .hpf-cover input { width: 100%; margin: 9px 0 5px; min-height: 30px; accent-color: var(--hp-blue); }\n    .hpf-cover-actions { display: grid; grid-template-columns: repeat(3,1fr); gap: 5px; }\n    .hpf-cover-actions button { min-height: 40px; display: flex; align-items: center; justify-content: center; gap: 5px; border: 0; border-radius: 9px; background: var(--hp-paper); font-size: 12px; }\n    .hpf-cover-actions svg { width: 14px; height: 14px; }\n    .hpf-opening { display: flex; align-items: center; gap: 9px; padding: 12px 1px 2px; font-size: 12px; color: var(--hp-secondary); }\n    .hpf-opening svg { width: 17px; height: 17px; flex: 0 0 auto; }\n    .hpf-opening.is-open { color: var(--hp-orange); }\n    .hpf-opening strong { margin-left: auto; font-weight: 600; }\n    .hpf-sheet details { margin-top: 13px; border-top: 1px solid var(--hp-line); padding-top: 6px; }\n    .hpf-sheet summary { padding: 9px 0; font-size: 12px; color: var(--hp-secondary); }\n    .hpf-extra { display: flex; align-items: center; gap: 8px; padding: 7px 0; font-size: 12px; }\n    .hpf-extra svg { width: 16px; height: 16px; color: var(--hp-secondary); }\n    .hpf-extra span:last-child { margin-left: auto; color: var(--hp-secondary); }\n    .hpf-empty { padding: 20px 0 14px; font-size: 13px; color: var(--hp-secondary); }\n    .hpf-alerts { display: grid; gap: 8px; }\n    ha-state-icon { --mdc-icon-size:18px; width:18px; height:18px; display:inline-flex; flex-shrink:0; }\n    .hpf-device ha-state-icon { --mdc-icon-size:22px; width:22px; height:22px; }\n    .hpf-more > span:first-of-type { flex:1; min-width:0; overflow-wrap:anywhere; }\n    .hpf-more > span:last-child { flex:0 0 auto; max-width:44%; overflow-wrap:anywhere; }\n    .hpf-sheet .hpf-room-photo { height:106px; margin:10px 0; }\n    .hpf-sheet-tabs { display:flex; padding:3px; gap:3px; border-radius:11px; background:var(--hp-soft); margin:0 0 10px; }\n    .hpf-sheet-tabs button { flex:1; min-height:38px; padding:6px 8px; border:0; border-radius:8px; background:transparent; font-size:12px; }\n    .hpf-sheet-tabs button[aria-pressed="true"] { background:var(--hp-paper); }\n    .hpf-group { margin:9px 0; padding:10px 12px; border-radius:14px; background:var(--hp-selected); }\n    .hpf-group-caption { display:flex; justify-content:space-between; gap:8px; font-size:12px; margin-bottom:8px; }\n    .hpf-group-caption span { color:var(--hp-secondary); }\n    .hpf-group-actions { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px; }\n    .hpf-group-actions.two { grid-template-columns:repeat(2,minmax(0,1fr)); }\n    .hpf-group-actions button { display:flex; align-items:center; justify-content:center; gap:5px; border:0; border-radius:8px; background:var(--hp-paper); min-height:44px; padding:5px; font-size:12px; }\n    .hpf-group-actions ha-icon { --mdc-icon-size:15px; width:15px; height:15px; }\n    .hpf-position-control { display:grid; grid-template-columns:35px minmax(0,1fr); gap:12px; align-items:center; margin:4px 0 10px; }\n    .hpf-cover-preview { width:32px; height:41px; display:block; position:relative; overflow:hidden; background:var(--hp-paper); border:2px solid var(--hp-glass); border-radius:3px; }\n    .hpf-cover-preview::after { content:""; position:absolute; inset:0 0 auto; height:var(--closed); background:repeating-linear-gradient(to bottom,var(--hp-blue) 0 3px,var(--hp-selected) 3px 5px); }\n    .hpf-cover-preview.is-screen::after { top:auto; bottom:0; height:calc(100% - var(--closed)); background:var(--hp-blue); opacity:.65; }\n    .hpf-range-labels { display:flex; justify-content:space-between; gap:6px; color:var(--hp-secondary); font-size:11px; }\n    .hpf-cover .hpf-cover-caption { gap:6px; flex-wrap:nowrap; }\n    .hpf-cover .hpf-cover-caption > span { min-width:0; overflow-wrap:anywhere; }\n    .hpf-cover-info { display:grid; place-items:center; flex:0 0 auto; width:32px; height:38px; padding:0; border:0; border-radius:8px; background:transparent; }\n    .hpf-equipment-group > summary { display:flex; align-items:center; gap:10px; min-height:52px; list-style:none; }\n    .hpf-equipment-group > summary::-webkit-details-marker { display:none; }\n    .hpf-equipment-group > summary > span { flex:1; min-width:0; }\n    .hpf-equipment-group strong,.hpf-equipment-group small { display:block; overflow-wrap:anywhere; }\n    .hpf-equipment-group strong { color:var(--hp-ink); font-weight:500; font-size:13px; }\n    .hpf-equipment-group small { margin-top:3px; font-size:11px; }\n    .hpf-sheet details.hpf-equipment-group { margin:0; padding:0; }\n    .hpf-equipment-group[open] > summary > ha-icon { transform:rotate(180deg); }\n    .hpf-floor-covers { display:flex; align-items:center; justify-content:center; gap:8px; width:calc(100% - 32px); margin:0 16px 4px; min-height:38px; padding:5px 10px; border:0; border-radius:10px; background:var(--hp-selected); font-size:12px; }\n    .hpf-map .hpf-room-marker.is-light ha-state-icon { color:var(--hp-secondary); background:var(--hp-paper); padding:4px; border-radius:50%; width:25px; height:25px; box-sizing:content-box; box-shadow:0 1px 5px #0002; }\n    .hpf-map .hpf-room-marker.is-light.is-on ha-state-icon { color:var(--hp-amber); background:var(--hp-warm); box-shadow:0 0 14px var(--hp-warm); }\n    .hpf-map .hpf-room-marker:not(.is-light) ha-state-icon { color:var(--hp-secondary); padding:3px; border-radius:7px; background:var(--hp-paper); box-sizing:content-box; }\n    .hpf-map .hpf-room-marker.is-alert ha-state-icon { color:var(--error-color,#b3261e); background:var(--hp-alert-bg); }\n    .hpf-aperture-layer .aperture-swing { fill:none; stroke:var(--hp-wall); stroke-width:2; stroke-dasharray:4 4; opacity:.6; }\n    .hpf-aperture-layer .aperture-leaf { stroke:var(--hp-wall); }\n    .hpf-aperture-layer .aperture-leaf.is-open,.hpf-aperture-layer .aperture-swing.is-open { stroke:var(--hp-orange); }\n    .hpf-placement .hpf-map { width:100%; }\n    .hpf-placement .hpf-zone { pointer-events:none; }\n    .hpf-map.is-editing .hpf-aperture,.hpf-map.is-editing .hpf-room-marker { touch-action:none; cursor:grab; z-index:4; }\n    .hpf-map.is-editing [data-edit-selected="true"] { outline:2px solid var(--hp-blue); outline-offset:-2px; background:var(--hp-selected); }\n    .hpf-placement-caption { padding:5px 12px 10px; font-size:11px; text-align:center; color:var(--hp-secondary); }\n    .hpf-alert-item { display: flex; align-items: center; gap: 12px; min-height: 61px; padding: 11px 14px; background: var(--hp-alert-bg); border: 0; border-radius: 15px; text-align: left; }\n    .hpf-alert-item > svg { width: 20px; height: 20px; color: var(--hp-orange); }\n    .hpf-alert-item strong { display: block; font-size: 13px; font-weight: 600; }\n    .hpf-alert-item small { display: block; margin-top: 4px; font-size: 12px; color: var(--hp-orange); }\n    .hpf-announcement { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); }\n    @media (max-width: 460px) {\n      .hpf-head { padding: 18px 16px 10px; }\n      .hpf-tools { padding: 0 16px 7px; gap: 6px; }\n      .hpf-preview-mark { font-size: 11px; }\n      .hpf-room-grid { grid-template-columns: repeat(2,minmax(0,1fr)); padding: 6px 14px 14px; gap: 8px; }\n      .hpf-room-tile { min-height: 91px; padding: 12px; }\n      .hpf-footer { padding: 8px 15px 12px; }\n      .hpf-sheet { padding: 16px; }\n      .hpf-room-name strong { font-size: 11px; }\n      .hpf-view button { min-width: 35px; padding: 5px 7px; }\n      .hpf-glance { gap: 3px; }\n      .hpf-glance button { padding-inline: 5px; font-size: 11px; gap: 4px; }\n      .hpf-room-photo { height: 120px; }\n      .hpf-photo-caption { padding: 8px; font-size: 11px; }\n      .hpf-photo-shortcut { border-radius: 12px; }\n    }\n    @media (pointer: coarse) {\n      .hpf-glance button, .hpf-view button, .hpf-cover-actions button, .hpf-footer button { min-height: 44px; }\n      .hpf-view button { min-width: 42px; }\n    }\n    @media (max-width: 360px) {\n      .hpf-name-full { display: none; }\n      .hpf-name-micro { display: inline; }\n      .hpf-mode-long { display: none; }\n      .hpf-mode-short { display: inline; }\n    }\n    @media (prefers-reduced-motion: reduce) { .hpf-room-floor { transition: none; } }\n\n    .hpf-level-picker { display:flex; gap:12px; align-items:center; font-size:12px; margin:8px 0; }\n    .hpf-level-picker select { flex:1; min-width:0; min-height:44px; font:inherit; color:var(--hp-ink); background:var(--hp-soft); border:1px solid var(--hp-line); border-radius:10px; padding:8px; }\n    /* Keep the slatted shutter/screen illustration; range fill represents closure/deployment. */\n    .hpf-home :is(ha-icon,ha-state-icon) { display:inline-flex; align-items:center; justify-content:center; line-height:1; vertical-align:middle; flex-shrink:0; }\n    .hpf-home button :is(ha-icon,ha-state-icon) { align-self:center; }\n    .hpf-map .hpf-room-marker :is(ha-icon,ha-state-icon),.hpf-map .hpf-room-marker.is-light ha-state-icon,.hpf-map .hpf-room-marker:not(.is-light) ha-state-icon { --mdc-icon-size:18px; width:32px; height:32px; box-sizing:border-box; padding:0; display:flex; align-items:center; justify-content:center; }\n    .hpf-map .hpf-room-marker.is-maintenance ha-state-icon { color:var(--hp-amber); background:var(--hp-warm); }\n    .hpf-room-activity { display:inline-flex; align-items:center; justify-content:center; gap:3px; color:var(--hp-blue); font-size:11px; }\n    .hpf-room-activity ha-state-icon { --mdc-icon-size:12px; width:12px; height:12px; }\n    .hpf-home { --hp-danger:light-dark(#b3261e,#ffb4ab); --hp-danger-bg:light-dark(#ffedeb,#48272b); }\n    .hpf-notice-footer { display:flex; align-items:center; justify-content:flex-start; flex-wrap:wrap; gap:6px; min-height:53px; padding:8px 12px; border-top:1px solid var(--hp-line); }\n    .hpf-notice-footer .hpf-footer-copy:empty { display:none; }\n    .hpf-notice-chip { display:inline-flex; align-items:center; justify-content:center; gap:5px; min-height:36px; padding:5px 8px; border:0; border-radius:10px; background:var(--hp-soft); font-size:12px; color:var(--hp-secondary); }\n    .hpf-notice-chip ha-icon { --mdc-icon-size:15px; width:15px; height:15px; }\n    .hpf-notice-chip strong { font-weight:600; font-variant-numeric:tabular-nums; }\n    .hpf-notice-chip.priority { color:var(--hp-orange); background:var(--hp-alert-bg); }\n    .hpf-notice-chip.priority.is-critical { color:var(--hp-danger); background:var(--hp-danger-bg); }\n    .hpf-notice-chip.maintenance { color:var(--hp-amber); background:var(--hp-warm); }\n    .hpf-notice-chip.info { color:var(--hp-blue); background:var(--hp-selected); }\n    .hpf-room-notices { display:flex; flex-wrap:wrap; gap:5px; margin:0 0 10px; }\n    .hpf-notice-tabs { display:grid; grid-template-columns:none; grid-auto-flow:column; grid-auto-columns:minmax(74px,1fr); overflow-x:auto; gap:4px; padding:3px; border-radius:12px; background:var(--hp-soft); }\n    .hpf-notice-tabs button { display:grid; place-items:center; gap:2px; min-width:0; min-height:48px; padding:5px 2px; border:0; border-radius:9px; background:transparent; color:var(--hp-secondary); font-size:12px; }\n    .hpf-notice-tabs button[aria-pressed="true"] { background:var(--hp-paper); color:var(--hp-ink); }\n    .hpf-notice-tabs button span { font-size:11px; font-variant-numeric:tabular-nums; }\n    .hpf-notice-filters { display:grid; grid-template-columns:repeat(auto-fit,minmax(120px,1fr)); gap:8px; margin:12px 0; }\n    .hpf-notice-filters label { display:grid; gap:5px; font-size:11px; color:var(--hp-secondary); }\n    .hpf-notice-filters select { width:100%; min-width:0; min-height:42px; padding:8px; border:1px solid var(--hp-line); border-radius:9px; background:var(--hp-soft); color:var(--hp-ink); font:inherit; font-size:12px; }\n    .hpf-notice-list { display:grid; gap:7px; }\n    .hpf-notice-row { display:flex; align-items:center; gap:10px; width:100%; min-height:72px; padding:12px; border:0; border-radius:12px; background:var(--hp-soft); text-align:left; }\n    .hpf-notice-row > span { display:grid; flex:1; min-width:0; gap:4px; }\n    .hpf-notice-row strong { font-weight:600; font-size:13px; overflow-wrap:anywhere; }\n    .hpf-notice-row .hpf-notice-reason { font-size:12px; overflow-wrap:anywhere; }\n    .hpf-notice-row small { font-size:11px; color:var(--hp-secondary); }\n    .hpf-notice-row.is-critical { background:var(--hp-danger-bg); }\n    .hpf-notice-row.is-critical > ha-icon,.hpf-notice-row.is-critical .hpf-notice-reason { color:var(--hp-danger); }\n    .hpf-notice-row.priority:not(.is-critical) > ha-icon { color:var(--hp-orange); }\n    .hpf-notice-row.maintenance > ha-icon { color:var(--hp-amber); }\n    .hpf-drawing .sliding-track { fill:none; stroke:var(--hp-glass); stroke-width:3; }\n    .hpf-drawing .sliding-panel { fill:none; stroke:var(--hp-glass); stroke-width:2; }\n\n    .hpf-notice-chip.ready { color:var(--success-color,light-dark(#237244,#8ed4a7)); background:light-dark(#eaf5ee,#203c2c); }\n    .hpf-notice-row.ready > ha-icon { color:var(--success-color,light-dark(#237244,#8ed4a7)); }\n    @media (max-width:460px) { .hpf-notice-tabs button { font-size:11px; } }\n\n    .hpf-notice-chip.battery { color:light-dark(#9a5900,#ffd18a); background:light-dark(#fff0da,#48351d); }\n    .hpf-notice-row.battery > ha-icon { color:light-dark(#9a5900,#ffd18a); }\n    .hpf-map .hpf-equipment-notice { --notice-color:var(--hp-amber); --notice-bg:var(--hp-warm); }\n    .hpf-map .hpf-equipment-notice.priority { --notice-color:var(--hp-orange); --notice-bg:var(--hp-alert-bg); }\n    .hpf-map .hpf-equipment-notice.is-critical { --notice-color:var(--hp-danger); --notice-bg:var(--hp-danger-bg); }\n    .hpf-map .hpf-equipment-notice.ready { --notice-color:light-dark(#237244,#8ed4a7); --notice-bg:light-dark(#eaf5ee,#203c2c); }\n    .hpf-map .hpf-equipment-notice.battery { --notice-color:light-dark(#9a5900,#ffd18a); --notice-bg:light-dark(#fff0da,#48351d); }\n    .hpf-map .hpf-equipment-notice ha-state-icon { color:var(--notice-color)!important; background:var(--notice-bg)!important; border:1px solid var(--notice-color); border-radius:11px; box-shadow:0 2px 6px #0002; }\n    .hpf-notice-count { position:absolute; top:0; right:0; display:grid; place-items:center; min-width:17px; height:17px; padding:0 3px; border:2px solid var(--hp-paper); border-radius:10px; background:var(--notice-color); color:light-dark(#fff,#20242b); font-size:10px; line-height:1; font-weight:700; }\n\n    .hpf-map .hpf-equipment-notice.info { --notice-color:var(--hp-blue); --notice-bg:var(--hp-selected); }\n    .hpf-map .hpf-equipment-notice.info ha-state-icon { opacity:.85; border:0; box-shadow:none; }\n    .hpf-equipment-notice.info .hpf-notice-count { display:none; }\n    .hpf-map .hpf-room-marker :is(ha-icon,ha-state-icon),.hpf-map .hpf-room-marker.is-light ha-state-icon,.hpf-map .hpf-room-marker:not(.is-light) ha-state-icon { --mdc-icon-size:14px; width:24px; height:24px; border-radius:7px; }\n    .hpf-map .hpf-room-marker.is-muted { opacity:.32; }\n    .hpf-map .hpf-room-marker.is-muted:is(:hover,:focus-visible) { opacity:1; }\n    .hpf-map .hpf-room-marker.is-muted .hpf-notice-count { box-shadow:none; }\n    .hpf-map .hpf-room-marker:not(.is-light) .hpf-notice-count { width:13px; height:13px; min-width:13px; font-size:9px; top:5px; right:5px; }\n    .hpf-levels { display:flex; flex-wrap:nowrap; flex-shrink:0; gap:2px; padding:3px; background:var(--hp-soft); border-radius:12px; }\n    .hpf-levels button { border:0; border-radius:9px; min-height:44px; padding:7px 9px; background:transparent; color:var(--hp-secondary); font:inherit; font-size:12px; font-weight:600; }\n    .hpf-levels button[aria-pressed="true"] { background:var(--hp-selected); color:var(--hp-ink); }\n    .hpf-home > .hpf-levels { margin:12px 16px; width:fit-content; }\n    .hpf-temperature-reading { display:inline-flex; align-items:center; gap:3px; }\n    .hpf-temperature-reading ha-icon { --mdc-icon-size:11px; width:11px; height:11px; }\n    .hpf-temperature-reading.is-heating { color:var(--hp-orange); }\n    .hpf-temperature-reading.is-conflict { color:var(--hp-amber); }\n    .hpf-room-name .hpf-heat-map-target { font-size:10px; color:var(--hp-blue); }\n    .hpf-climate-shortcut { width:100%; display:flex; align-items:center; gap:10px; min-height:58px; border:0; border-radius:15px; padding:12px; margin:0 0 10px; background:var(--hp-selected); color:var(--hp-ink); text-align:left; }\n    .hpf-climate-shortcut > span { flex:1; font-size:12px; }\n    .hpf-climate-shortcut strong { display:block; margin-top:3px; font-size:12px; color:var(--hp-secondary); font-weight:500; }\n    .hpf-climate-sheet .hpf-sheet-head { margin-bottom:12px; }\n    .hpf-thermostat { padding:14px; border-radius:20px; background:var(--hp-soft); margin-bottom:10px; }\n    .hpf-thermostat-head { display:flex; align-items:center; justify-content:space-between; gap:8px; }\n    .hpf-thermostat-head > span { display:flex; align-items:center; gap:8px; min-width:0; }\n    .hpf-thermostat-head strong { font-size:12px; line-height:1.3; }\n    .hpf-thermostat-head ha-state-icon { width:20px; height:20px; --mdc-icon-size:20px; color:var(--hp-secondary); }\n    .hpf-heat-status { display:flex; align-items:center; justify-content:center; gap:5px; margin:4px 0; font-size:12px; color:var(--hp-secondary); }\n    .hpf-heat-status ha-icon { width:14px; height:14px; --mdc-icon-size:14px; }\n    .hpf-heat-status.heating { color:var(--hp-orange); }\n    .hpf-heat-status.conflict { color:var(--hp-amber); }\n    .hpf-thermostat-dial { display:grid; grid-template-columns:48px 1fr 48px; align-items:center; gap:8px; max-width:340px; margin:10px auto 12px; }\n    .hpf-thermostat-dial > div { text-align:center; }\n    .hpf-thermostat-dial button { width:48px; height:48px; display:grid; place-items:center; border:0; border-radius:50%; background:var(--hp-paper); color:var(--hp-ink); }\n    .hpf-thermostat-dial button ha-icon { width:22px; height:22px; --mdc-icon-size:22px; }\n    .hpf-heat-setpoint-label { font-size:11px; color:var(--hp-secondary); }\n    .hpf-thermostat-dial output { display:block; font-size:clamp(38px,7vw,48px); line-height:1.2; font-weight:500; letter-spacing:-1.5px; font-variant-numeric:tabular-nums; }\n    .hpf-heat-measurement { display:flex; align-items:baseline; justify-content:center; flex-wrap:wrap; gap:4px 6px; font-size:11px; color:var(--hp-secondary); text-align:center; }\n    .hpf-heat-measurement strong { color:var(--hp-ink); font-size:14px; }\n    .hpf-heat-measurement > span { flex-basis:100%; font-size:10px; }\n    .hpf-heat-pending,.hpf-heat-conflict { margin:10px 0; font-size:11px; color:var(--hp-amber); text-align:center; line-height:1.4; }\n    .hpf-heat-presets,.hpf-heat-modes { display:grid; grid-template-columns:repeat(var(--preset-count,3),minmax(0,1fr)); gap:3px; margin-top:14px; padding:3px; border-radius:12px; background:var(--hp-paper); }\n    .hpf-heat-presets button,.hpf-heat-modes button { min-width:0; min-height:44px; padding:4px 2px; border:0; border-radius:9px; background:transparent; font-size:clamp(10px,2.6vw,11px); color:var(--hp-secondary); white-space:nowrap; }\n    .hpf-heat-presets button[aria-pressed="true"],.hpf-heat-modes button[aria-pressed="true"] { background:var(--hp-selected); color:var(--hp-blue); font-weight:650; }\n    .hpf-heat-overview { display:flex; flex-wrap:wrap; gap:10px; padding:4px 0 14px; font-size:12px; color:var(--hp-secondary); }\n    .hpf-heat-room { display:flex; align-items:center; gap:10px; text-align:left; width:100%; min-height:66px; border:0; border-bottom:1px solid var(--hp-line); background:transparent; padding:10px 0; }\n    .hpf-heat-room > span:first-of-type { flex:1; min-width:0; }\n    .hpf-heat-room strong { display:block; font-size:13px; }\n    .hpf-heat-room small { display:block; margin-top:4px; font-size:11px; color:var(--hp-secondary); }\n    .hpf-heat-room-values { text-align:right; font-variant-numeric:tabular-nums; }\n    .hpf-heat-room-values small { color:var(--hp-blue); }\n    .hpf-heat-room.heating > ha-icon { color:var(--hp-orange); }\n    .hpf-heat-room.conflict > ha-icon,.hpf-heat-room.conflict > span:first-of-type small { color:var(--hp-amber); }\n    .hpf-heat-batch { border:1px solid var(--hp-line); border-radius:14px; padding:0 12px 12px; margin-top:14px; }\n    .hpf-heat-batch summary { min-height:44px; padding:14px 0 6px; cursor:pointer; font-size:12px; }\n    .hpf-heat-batch label { display:flex; flex-direction:column; gap:6px; margin-top:8px; font-size:12px; }\n    .hpf-heat-batch select { min-height:44px; width:100%; border:1px solid var(--hp-line); border-radius:10px; background:var(--hp-paper); color:var(--hp-ink); padding:8px; }\n    .hpf-heat-batch p { font-size:11px; color:var(--hp-secondary); }\n    .hpf-heat-batch > button { width:100%; min-height:44px; border:0; border-radius:11px; color:var(--hp-blue); background:var(--hp-selected); }\n\n    .hpf-heat-modes { margin-top:10px; }\n    .hpf-heat-status.idle,.hpf-heat-status.enabled { color:var(--hp-good); }\n    .hpf-heat-profiles { margin-top:14px; border-top:1px solid var(--hp-line); padding-top:10px; }\n    .hpf-heat-profiles summary { font-size:11px; color:var(--hp-secondary); cursor:pointer; min-height:32px; align-content:center; }\n    .hpf-heat-profiles p { font-size:10px; line-height:1.4; color:var(--hp-secondary); }\n\n/* The room view keeps the visual and real controls in one document flow. */\n.hpf-viewport{position:relative;width:calc(100% - 24px);max-width:600px;margin:16px auto 8px;overflow:hidden;border-radius:14px;touch-action:pan-y;isolation:isolate}\n.hpf-viewport.is-zoomed{touch-action:none;cursor:grab}\n.hpf-viewport>.hpf-map{width:100%;max-width:none;margin:0;transform-origin:center;will-change:transform}\n.hpf-plan-camera{position:absolute;z-index:4;left:10px;top:10px;display:flex;align-items:center;gap:1px;border:1px solid var(--hp-line);border-radius:12px;background:var(--hp-paper);box-shadow:0 2px 12px #0000000d}\n.hpf-plan-camera button{border:0;background:transparent;color:var(--hp-ink);min-width:38px;min-height:44px;font:600 16px system-ui}\n.hpf-plan-camera button:nth-child(2){font-size:10px;min-width:45px}.hpf-plan-camera button:disabled{opacity:.3}\n.hpf-scene-entry{z-index:4}.hpf-entry-label{position:absolute;left:7px;right:7px;bottom:34px;color:#fff;font-size:8px;letter-spacing:.04em;text-shadow:0 1px 5px #000;background:#2336457a;border-radius:6px;padding:3px 5px;text-align:center}\n.hpf-explorer-head{display:flex;align-items:center;gap:12px;padding:18px 18px 12px}.hpf-explorer-head>button{display:grid;place-items:center;flex:none;width:44px;height:44px;border:0;border-radius:14px;background:var(--hp-soft);color:var(--hp-ink)}\n.hpf-explorer-head h2{font-size:22px;letter-spacing:-.5px;margin:2px 0 0}.hpf-explorer-level{font-size:10px;color:var(--hp-secondary)}.hpf-explorer-temp{margin-left:auto;font-size:18px;white-space:nowrap}\n.hpf-explorer-layout{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(270px,.85fr);gap:18px;padding:0 18px 18px;align-items:start}\n.hpf-room-visual{min-width:0;position:sticky;top:12px}.hpf-visual-tabs{display:flex;padding:4px;gap:3px;border-radius:12px;background:var(--hp-soft);margin:0 0 10px}.hpf-visual-tabs button{display:flex;justify-content:center;align-items:center;gap:4px;flex:1;min-width:0;min-height:40px;padding:6px;border:0;border-radius:9px;font:600 11px system-ui;background:transparent;color:var(--hp-secondary)}.hpf-visual-tabs button[aria-pressed=true]{background:var(--hp-paper);color:var(--hp-ink);box-shadow:0 1px 5px #0000000d}.hpf-visual-tabs ha-icon{--mdc-icon-size:16px;width:16px;height:16px}\n.hpf-explorer-photo{position:relative;aspect-ratio:1.15;overflow:hidden;border-radius:20px;background:var(--hp-soft)}.hpf-explorer-photo img{display:block;width:100%;height:100%;object-fit:cover}.hpf-gallery-controls{display:flex;align-items:center;gap:14px;position:absolute;bottom:12px;left:50%;transform:translateX(-50%);padding:3px 6px;border-radius:14px;color:#fff;background:#243340d6;font-size:11px}.hpf-gallery-controls button{height:38px;width:38px;border:0;background:transparent;font-size:23px;color:inherit;border-radius:10px}\n.hpf-room-workspace .hpf-room-commands{min-width:0}.hpf-room-workspace .hpf-sheet{position:relative;inset:auto;max-height:none;overflow:visible;width:100%;padding:0;margin:0;border:0;border-radius:0;box-shadow:none;background:transparent;z-index:auto}.hpf-room-workspace .hpf-sheet-head h3{font-size:14px}.hpf-room-workspace .hpf-sheet-head [data-close]{display:none}\n.hpf-scene-caption{font-size:10px;color:var(--hp-secondary);line-height:1.5;margin:10px 2px}.hpf-scene-equipment{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:6px;margin:8px 0;min-width:0}.hpf-scene-equipment button{display:grid;grid-template-columns:17px minmax(0,1fr);align-items:center;gap:6px;min-height:44px;min-width:0;border:1px solid var(--hp-line);border-radius:10px;padding:7px 8px;background:var(--hp-paper);color:var(--hp-secondary);font:500 10px/1.3 system-ui;text-align:left}.hpf-scene-equipment button>span{min-width:0;overflow-wrap:break-word}.hpf-scene-equipment button[aria-pressed=true]{background:var(--hp-blue-soft);color:var(--hp-blue);border-color:var(--hp-blue)}.hpf-scene-equipment ha-icon{width:17px;height:17px;--mdc-icon-size:17px}@media(max-width:460px){.hpf-scene-equipment{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:350px){.hpf-scene-equipment{grid-template-columns:repeat(2,minmax(0,1fr))}}\n\n.hpf-scene-control{border:1px solid var(--hp-blue);background:var(--hp-soft);padding:12px;border-radius:17px;margin:0 0 14px}.hpf-scene-control-title{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:13px}.hpf-scene-control-title button{border:0;border-radius:9px;width:36px;height:36px;display:grid;place-items:center;background:var(--hp-paper);color:var(--hp-ink)}.hpf-scene-control .hpf-device{width:100%}.hpf-brightness{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:11px;margin:12px 0}.hpf-brightness output{margin-left:auto}.hpf-brightness input{width:100%;min-height:36px;accent-color:var(--hp-blue)}.hpf-tv-control{display:flex;align-items:center;justify-content:space-between;font-size:12px}.hpf-tv-control button{display:flex;gap:6px;align-items:center;min-height:44px;border:0;border-radius:10px;padding:8px 12px;background:var(--hp-paper);color:var(--hp-ink)}\n.hpf-room-flat{display:grid;place-items:center;min-height:280px;aspect-ratio:1.15;background:var(--hp-soft);border-radius:20px;padding:24px}.hpf-room-flat svg{width:100%;height:100%;max-height:400px}.hpf-room-flat>span{font-size:11px;color:var(--hp-secondary)}.hpf-room-outline{fill:none;stroke:var(--hp-wall);stroke-width:2}.hpf-room-flat .wall{fill:none;stroke:var(--hp-wall);stroke-width:3}\n@media(max-width:650px){.hpf-explorer-layout{grid-template-columns:minmax(0,1fr);gap:14px;padding:0 12px 16px}.hpf-room-visual{position:static}.hpf-explorer-head{padding:14px 12px 12px}.hpf-explorer-head h2{font-size:20px}.hpf-explorer-temp{font-size:16px}.hpf-plan-camera{top:6px;left:6px}.hpf-plan-camera button{min-width:32px}.hpf-entry-label{display:none}.hpf-room-workspace .hpf-sheet-head{display:none}.hpf-room-flat{min-height:260px}}\n\n\n\n.hpf-device>span{min-width:0}.hpf-device strong{overflow-wrap:anywhere}\n\n.hpf-room-workspace{overflow:clip}\n\n/* Separate details access keeps light toggles unambiguous. */\n.hpf-light-control{position:relative;min-width:0}.hpf-light-control>.hpf-device{width:100%;height:100%;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:22px auto;align-content:start;gap:6px;padding:12px 13px}.hpf-light-control>.hpf-device>span{width:100%}.hpf-light-control .hpf-device strong{overflow-wrap:normal;word-break:normal;line-height:1.3}.hpf-light-info{position:absolute;right:0;top:0;border:0;background:transparent;color:var(--hp-secondary);width:44px;height:44px;min-width:44px;min-height:44px;display:grid;place-items:center}.hpf-light-info ha-icon{width:16px;height:16px;--mdc-icon-size:16px}\n.hpf-media-control{display:flex;align-items:center;gap:8px;border-radius:13px;padding:10px;background:var(--hp-soft);margin:6px 0;min-width:0}.hpf-media-control>span{display:grid;gap:3px;flex:1;min-width:0;font-size:12px}.hpf-media-control small{font-size:10px;color:var(--hp-secondary)}.hpf-media-control>button{border:0;border-radius:9px;background:var(--hp-paper);color:var(--hp-ink);min-height:44px;min-width:44px;font-size:10px;display:inline-flex;gap:5px;align-items:center;justify-content:center}.hpf-media-control>button:disabled{opacity:.4}\n.hpf-map .hpf-room-marker.hpf-notice-anchor{margin-left:20px;margin-top:-19px;z-index:5}\n\n\n/* A room preview can be browsed without leaving the house plan. */\n.hpf-preview-image{position:relative;display:flex;flex:1;min-height:0;width:100%;padding:0;border:0;background:var(--hp-soft)}.hpf-preview-image img{height:100%;flex:1;display:block}.hpf-preview-image .hpf-entry-label{bottom:7px;display:flex;align-items:center;justify-content:center;gap:6px}.hpf-entry-label ha-icon{width:12px;height:12px;--mdc-icon-size:12px}.hpf-preview-navigation{display:flex;align-items:center;min-height:38px;flex:none;width:100%;background:var(--hp-paper)}.hpf-preview-navigation button{border:0;background:transparent;color:var(--hp-ink);min-height:38px;min-width:38px;padding:0 3px;font-size:20px;flex:none}.hpf-preview-navigation [data-preview-name]{flex:1;min-width:0;font:600 10px system-ui;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hpf-preview-navigation button:focus-visible{outline-offset:-3px}\n\n/* Room groups stay directly visible; colours supplement text and counters. */\n.hpf-explorer-head{flex-wrap:wrap}.hpf-room-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-left:auto;flex:0 1 390px;min-width:0}.hpf-room-summary:empty{display:none}.hpf-room-summary button{display:flex;align-items:center;gap:7px;min-height:48px;min-width:0;text-align:left;padding:7px 9px;border:1px solid var(--hp-line);border-radius:12px;background:var(--hp-soft);color:var(--hp-secondary)}.hpf-room-summary button>ha-icon{--mdc-icon-size:19px;width:19px;height:19px;flex:none}.hpf-room-summary button span{min-width:0}.hpf-room-summary strong,.hpf-room-summary small{display:block}.hpf-room-summary strong{font-size:12px;color:var(--hp-ink)}.hpf-room-summary small{font-size:10px;white-space:normal;line-height:1.25;margin-top:3px}.hpf-room-summary .is-active.lights{color:var(--hp-amber);background:var(--hp-warm)}.hpf-room-summary .is-active.covers{color:var(--hp-blue);background:var(--hp-selected)}.hpf-room-summary .is-active.openings{color:var(--hp-orange);background:var(--hp-alert-bg)}\n.hpf-group-caption{align-items:center}.hpf-group-caption strong{flex:1}.hpf-group-caption span{white-space:nowrap}.hpf-group-info{display:grid;place-items:center;width:32px;height:32px;min-height:32px;flex:none;padding:0;border:0;border-radius:8px;background:transparent;color:var(--hp-ink)}.hpf-group-info ha-icon{--mdc-icon-size:18px;width:18px;height:18px}.hpf-cover-presets{display:flex;align-items:center;gap:5px;margin-top:7px}.hpf-cover-presets>span{font-size:10px;color:var(--hp-secondary);margin-right:3px;white-space:nowrap}.hpf-cover-presets button{flex:1;min-width:0;min-height:36px;border:1px solid var(--hp-line);border-radius:18px;padding:6px;background:var(--hp-soft);color:var(--hp-ink);font-size:11px}.hpf-cover-presets button[aria-pressed=true]{background:var(--hp-selected);border-color:var(--hp-blue);color:var(--hp-blue)}\n@media(max-width:650px){.hpf-room-summary{flex-basis:100%;max-width:none;margin-left:0}.hpf-room-summary button{padding:6px 8px}.hpf-cover-presets button{min-height:44px}}\n';

// src/candidate/home-plan-compact-room.css
var home_plan_compact_room_default = `/* Scoped to the opt-in room layout. Breakpoints follow the card, not the Lovelace viewport. */
.hp-compact *{box-sizing:border-box}
.hp-compact [hidden]{display:none!important}
.hpf-home.hp-compact{container:compact / inline-size;color-scheme:dark;--text:#fbf9fc;--muted:#c0bbc8;--line:#ffffff1a;--tile:#2e2c36;--gold:#ffda8b;--blue:#b5c7ff;--rose:#ffadac;--mint:#a8e7ce}
.hpf-home.hp-compact{margin:0;color:var(--text);background:radial-gradient(ellipse at 18% 0%,#39303f 0,transparent 58%),linear-gradient(130deg,#25232c,#1c1b22 85%);font:500 15px/1.35 Inter,system-ui,"Segoe UI",sans-serif;letter-spacing:-.015em;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.hp-compact button,.hp-compact input{font:inherit;color:inherit;letter-spacing:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.hp-compact button{border:0;background:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0;transition:.16s background-color,.16s filter}
.hp-compact button:disabled{opacity:.42;cursor:default}
.hp-compact button:not(:disabled):hover{filter:brightness(1.13)}
.hp-compact button:focus-visible,.hp-compact input:focus-visible{outline:3px solid #d5c9ff;outline-offset:3px}
.hp-compact h2,.hp-compact h3,.hp-compact p{margin:0}
.hp-compact h2{font-size:clamp(28px,2.7cqw,39px);line-height:1.15;letter-spacing:-.05em;font-weight:650}
.hp-compact h3{font-size:20px;letter-spacing:-.036em;font-weight:630}
.hp-compact b,.hp-compact strong{font-weight:620}
.hp-compact .frame{width:min(1300px,94%);margin:0 auto;padding:clamp(16px,2.4cqw,38px) 0 20px}
.hp-compact :is(header,.inline,.room-title,.summary,.line,.legend,.group,.quick,.stepper,.device){display:flex;align-items:center}
.hp-compact .symbol{display:block;width:21px;height:21px;flex-shrink:0;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.hp-compact header{justify-content:space-between;gap:15px;margin-bottom:clamp(21px,2.7cqw,38px)}
.hp-compact .location{font-size:13px;font-weight:520;color:#d0c7d7;gap:7px;margin-bottom:8px}
.hp-compact .location svg{width:17px;height:17px}
.hp-compact .room-title{gap:16px}
.hp-compact .temp{gap:4px;padding:6px 12px;font-size:16px;letter-spacing:-.035em;font-weight:570;color:#f1e5ff;border:1px solid #e8ccff19;border-radius:20px;background:#d7baff12;white-space:nowrap}
.hp-compact .temp svg{width:17px;height:17px;color:#d6b8ee}
.hp-compact .summary{gap:24px}
.hp-compact .s-stat{min-height:43px;display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;align-content:center;align-items:center;gap:3px 11px;font-size:13px;color:var(--muted)}
.hp-compact .s-stat+.s-stat{border-left:1px solid var(--line);padding-left:24px}
.hp-compact .s-stat b{font-size:15px;color:var(--text)}
.hp-compact .s-stat>svg{grid-row:1/3;width:24px;height:24px}
.hp-compact .s-stat:first-child>svg,.hp-compact .schedule{color:var(--gold)}
.hp-compact .s-stat:nth-child(2)>svg{color:var(--blue)}
.hp-compact .s-stat:last-child>svg{color:var(--mint)}
.hp-compact .schedule{gap:5px;font-weight:550;white-space:nowrap}
.hp-compact .schedule svg{width:15px;height:15px}
.hp-compact .fault{color:var(--rose);font-size:13px}
.hp-compact .layout{display:grid;grid-template-columns:minmax(0,1.02fr) minmax(510px,1fr);gap:clamp(24px,3.3cqw,54px)}
.hp-compact .visual{border-radius:26px;overflow:hidden;position:relative;isolation:isolate;box-shadow:0 12px 40px #0e0b1420;min-height:0;background:#292832}
.hp-compact .photo,.hp-compact .plan,.hp-compact .visual:after{position:absolute;inset:0;overflow:hidden}
.hp-compact .visual:after{content:'';border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff18;background:linear-gradient(0deg,#120f1966,transparent 24%);pointer-events:none}
.hp-compact .plan{display:flex;justify-content:center;align-items:center;padding:24px 12px 80px;background-color:#252632;background-image:radial-gradient(#ffffff16 1px,transparent 1px);background-size:18px 18px}
.hp-compact .plan>svg{width:100%;height:100%;display:block}
.hp-compact .view-buttons{position:absolute;inset:auto 18px 18px;display:flex;justify-content:space-between;align-items:center;z-index:1}
.hp-compact .view-switch,.hp-compact .expand{padding:4px;border-radius:40px;background:#222029b8;backdrop-filter:blur(18px);border:1px solid #ffffff2b;box-shadow:0 3px 15px #16131d12}
.hp-compact .view-switch{display:flex}
.hp-compact .view-switch button{min-height:38px;border-radius:24px;padding:0 16px;font-size:14px;font-weight:570}
.hp-compact .view-switch svg,.hp-compact .expand svg{width:18px;height:18px}
.hp-compact .view-switch button[aria-pressed=true]{color:#25222d;background:#faf9f8}
.hp-compact .expand{height:46px;width:46px}
.hp-compact aside{min-width:0}
.hp-compact .line{justify-content:space-between;gap:10px}
.hp-compact .group{gap:8px}
.hp-compact .pill{min-height:40px;padding:0 14px;background:#ffffff0b;border:1px solid #ffffff14;color:#e8e4ed;border-radius:36px;font-size:13px;font-weight:550;white-space:nowrap}
.hp-compact .pill svg{width:17px;height:17px}
.hp-compact .pill:hover{background:#ffffff16}
.hp-compact .lights{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;margin-top:16px}
.hp-compact .tile,.hp-compact .motions{border:1px solid #ffffff10;border-radius:21px;background:var(--tile)}
.hp-compact .tile{padding:17px 18px}
.hp-compact .scheduled{grid-column:1/-1}
.hp-compact .lit{background:linear-gradient(115deg,#51422c,#3a322b);border-color:#eac37c59;color:#fff4d9}
.hp-compact .device{gap:12px;min-width:0}
.hp-compact .well{width:46px;height:46px;display:grid;place-items:center;flex-shrink:0;border-radius:50%;background:#ffffff0d;color:#d1cdd9}
.hp-compact .well svg{width:24px;height:24px}
.hp-compact .lit .well{background:var(--gold);color:#4b3713}
.hp-compact .well.pine svg{width:28px;height:28px;stroke-width:1.6}
.hp-compact .device b{font-size:16px;overflow-wrap:anywhere;line-height:1.2;display:block;letter-spacing:-.025em}
.hp-compact .device .state{display:flex;align-items:center;gap:5px;font-size:13px;color:var(--muted);margin-top:5px}
.hp-compact .lit .state{color:var(--gold)}
.hp-compact .compact{text-align:left;justify-content:flex-start;min-height:92px;padding:16px;gap:11px}
.hp-compact .compact .well{width:42px;height:42px}
.hp-compact .compact b{font-size:15px}
.hp-compact .warn{background:#3c2b33;border-color:#ee929451}
.hp-compact .warn .well{background:#ff999821}
.hp-compact .warn .well,.hp-compact .warn .state{color:var(--rose)}
.hp-compact .warn .state{font-weight:640}
.hp-compact .warn .state svg{width:15px;height:15px;stroke-width:2}
.hp-compact .group-fault{color:var(--rose);font-size:13px;font-weight:600;gap:6px;margin:6px 0}
.hp-compact .group-fault svg{width:16px;height:16px}
.hp-compact .warn .time-period{background:#ffdfb4;box-shadow:none}
.hp-compact .warn.brief :is(.sky-haze,.sky-arc){opacity:.28}
.hp-compact .switch{flex:none;display:inline-grid;align-items:center;min-height:44px;width:45px;padding:0;justify-content:stretch;position:relative}
.hp-compact .switch:before,.hp-compact .switch:after{content:'';display:block;grid-area:1/1}
.hp-compact .switch:before{width:45px;height:26px;border-radius:20px;background:#585662}
.hp-compact .switch:after{width:20px;height:20px;margin:0 3px;border-radius:50%;background:#f8f6fa;box-shadow:0 1px 5px #0002;transition:transform .19s ease-in-out}
.hp-compact [aria-checked=true] .switch:before,.hp-compact .switch[aria-checked=true]:before{background:var(--gold)}
.hp-compact [aria-checked=true] .switch:after,.hp-compact .switch[aria-checked=true]:after{background:#4b381a;transform:translateX(19px)}
.hp-compact .compact .switch{margin-left:auto}
.hp-compact .quick{gap:17px}
.hp-compact .quick .pill{color:var(--gold);border-color:#ffda8b50;background:#ffda8b0e;font-size:14px;min-height:38px}
.hp-compact .timer{margin-top:18px}
.hp-compact .legend{justify-content:space-between;gap:8px;font-size:14px}
.hp-compact .legend .inline{gap:6px}
.hp-compact .legend svg{width:17px;height:17px;color:var(--gold)}
.hp-compact .legend strong{font-size:15px;color:var(--gold);white-space:nowrap}
.hp-compact .track{height:6px;border-radius:12px;background:#ffffff22;margin:11px 0 3px;overflow:hidden}
.hp-compact .fill{display:block;height:100%;background:var(--gold);border-radius:inherit;width:0%;transition:width .25s ease}
.hp-compact .scheduled:not(.lit) .fill{background:var(--blue)}
.hp-compact .scheduled:not(.lit) .legend :is(strong,svg){color:var(--blue)}
.hp-compact .shades{margin-top:29px}
.hp-compact .motions{margin-top:15px;padding:0 20px}
.hp-compact .motor{padding:17px 0 11px}
.hp-compact .motor+.motor{border-top:1px solid #ffffff18}
.hp-compact .motor .well{color:var(--blue);background:#8aaaff19}
.hp-compact .motor .well svg{width:23px;height:23px}
.hp-compact .motor.projector .well{color:#d8bfff;background:#b890ff19}
.hp-compact .stepper{gap:7px}
.hp-compact .stepper button{border:1px solid #ffffff10;border-radius:15px;background:#ffffff09;width:50px;height:42px}
.hp-compact .stepper button:not(:disabled):hover{background:#ffffff1d}
.hp-compact .stepper button svg{width:22px;height:22px;stroke-width:2}
.hp-compact .stepper button.stop svg{width:18px;height:18px;stroke-width:0;fill:currentColor}
.hp-compact .stepper button.stop.running{background:var(--blue);color:#272736}
.hp-compact .motor .state{font-weight:510}
.hp-compact .slider{display:flex;align-items:center;gap:14px;margin-top:7px;color:var(--blue)}
.hp-compact .motor.projector .slider{color:#ceb4fb}
.hp-compact input[type=range]{width:100%;height:33px;appearance:none;background:transparent;margin:0;padding:0;min-width:0;--pc:100%;--tint:currentColor;--rail:linear-gradient(90deg,var(--tint) 0 var(--pc),#ffffff22 var(--pc) 100%)}
.hp-compact input[type=range]::-webkit-slider-runnable-track{border:0;height:6px;border-radius:6px;background:var(--rail)}
.hp-compact input[type=range]::-webkit-slider-thumb{appearance:none;height:17px;width:17px;background:currentColor;border-radius:100%;margin-top:-5.5px;box-shadow:0 0 0 3px #302e38,0 0 0 4px #ffffff24}
.hp-compact input[type=range]::-moz-range-track{height:6px;border-radius:6px;background:var(--rail)}
.hp-compact input[type=range]::-moz-range-thumb{height:17px;width:17px;background:currentColor;border:0;border-radius:50%;box-shadow:0 0 0 3px #302e38,0 0 0 4px #ffffff24}
.hp-compact output{flex:none;text-align:right;font-size:14px;font-weight:600;min-width:46px}


@container compact (max-width:1160px){
.hp-compact .summary{gap:16px}
.hp-compact .s-stat+.s-stat{padding-left:16px}
.hp-compact .s-stat{gap:2px 8px}
.hp-compact .tile.compact{padding:14px;gap:9px}
.hp-compact .compact .well{width:37px;height:37px}
.hp-compact .device.compact b{font-size:14px}
.hp-compact .compact .well svg{width:21px;height:21px}
.hp-compact .lights{gap:10px}
.hp-compact .device.compact .switch{transform:scale(.88)}
}
@container compact (max-width:1000px){
.hp-compact .layout{grid-template-columns: minmax(0,.85fr) minmax(454px,1fr);gap:20px}
.hp-compact .frame{width:95%}
.hp-compact .room-title{gap:10px}
.hp-compact .temp{font-size:14px;padding:5px 10px}
.hp-compact .s-stat>svg{width:20px;height:20px}
.hp-compact .s-stat,.hp-compact .s-stat b,.hp-compact .s-stat .fault{font-size:12px}
.hp-compact .pill{font-size:12px;padding:0 10px}
.hp-compact .tile.compact{padding:10px;gap:7px}
.hp-compact .device.compact b{font-size:13px}
.hp-compact .motions{padding:0 16px}
.hp-compact .device .state{font-size:12px}
}
@container compact (max-width:860px){
.hp-compact .frame{width:min(94%,650px);padding-top:23px}
.hp-compact .frame header{display:block;margin-bottom:18px}
.hp-compact .room-title{justify-content:space-between}
.hp-compact h2{font-size:30px}
.hp-compact .summary{margin-top:19px;justify-content:space-between;gap:10px;border-top:1px solid var(--line);padding-top:16px}
.hp-compact .summary .s-stat{font-size:13px}
.hp-compact .s-stat b{font-size:14px}
.hp-compact .layout{display:flex;flex-direction:column;gap:22px}
.hp-compact .visual{height:clamp(195px,48cqw,306px);border-radius:20px}
.hp-compact .view-buttons{inset:auto 12px 12px}
.hp-compact .view-switch button{min-height:32px;font-size:12px;padding:0 13px}
.hp-compact .expand{height:42px;width:42px}
.hp-compact .tile.compact{padding:15px;min-height:83px}
.hp-compact .device.compact b{font-size:15px}
.hp-compact .compact .well{width:40px;height:40px}
.hp-compact .lights{margin-top:13px}
.hp-compact .shades{margin-top:22px}
}
@container compact (max-width:540px){
.hp-compact .frame{width:calc(100% - 32px);padding-top:20px}
.hp-compact .summary .s-stat{font-size:12px;gap:4px 5px}
.hp-compact .s-stat b{font-size:13px}
.hp-compact .s-stat+.s-stat{padding-left:12px}
.hp-compact .s-stat>svg{grid-column:1;grid-row:1;width:16px;height:16px}
.hp-compact .s-stat b{grid-column:1/3;grid-row:2}
.hp-compact .s-stat:first-child b{grid-row:1;grid-column:2}
.hp-compact .s-stat .schedule{grid-column:1/3;font-size:12px}
.hp-compact .s-stat:first-child .fault{display:none}
.hp-compact .s-stat:first-child .narrow-fault{display:inline!important;color:var(--rose);font-size:11px}
.hp-compact .s-stat:nth-child(2),.hp-compact .s-stat:nth-child(3){justify-items:center;justify-content:center}
.hp-compact .s-stat:nth-child(2)>svg,.hp-compact .s-stat:nth-child(3)>svg{width:15px;height:15px}
.hp-compact .room-title h2{font-size:27px}
.hp-compact .temp{font-size:14px}
.hp-compact .location{font-size:12px;margin-bottom:6px}
.hp-compact .line h3,.hp-compact h3{font-size:18px}
.hp-compact .group{gap:5px}
.hp-compact .group .pill{min-height:38px;padding:0 11px}
.hp-compact .group .pill svg{display:none}
.hp-compact .tile{padding:15px;border-radius:17px}
.hp-compact .well{width:39px;height:39px}
.hp-compact .well.pine svg{width:25px;height:25px}
.hp-compact .device{gap:9px}
.hp-compact .device b{font-size:15px}
.hp-compact .device .state{margin-top:4px}
.hp-compact .quick{gap:11px}
.hp-compact .quick .pill{padding:0 10px;font-size:12px;min-height:37px}
.hp-compact .legend,.hp-compact .legend strong{font-size:13px}
.hp-compact .legend .inline{gap:4px}
.hp-compact .timer{margin-top:13px}
.hp-compact .legend svg{width:15px;height:15px}
.hp-compact .lights{gap:9px}
.hp-compact .tile.compact{flex-wrap:wrap;padding:12px 13px;gap:7px;min-height:105px;align-content:space-between}
.hp-compact .tile.compact .well{width:32px;height:32px}
.hp-compact .tile.compact .well svg{width:19px;height:19px}
.hp-compact .tile.compact .device-title{width:100%;order:3;flex:0 0 100%}
.hp-compact .tile.compact b{font-size:14px}
.hp-compact .device.compact .switch{min-height:32px;transform-origin:100% center}
.hp-compact .motions{margin-top:12px;border-radius:17px;padding:0 13px}
.hp-compact .stepper{gap:5px}
.hp-compact .stepper button{width:40px;height:41px;border-radius:12px}
.hp-compact .motor{padding:14px 0 8px}
.hp-compact .motor .well{width:35px;height:35px}
.hp-compact .motor .well svg{width:20px;height:20px}
.hp-compact .motor .device b{font-size:14px}
.hp-compact .motor .state{font-size:11px}
.hp-compact .slider{margin:8px 4px 0;gap:10px}
.hp-compact .slider output{font-size:13px}
}
@container compact (max-width:390px){
.hp-compact .summary .s-stat{gap:3px 4px;font-size:11px}
.hp-compact .s-stat b{font-size:12px}
.hp-compact .s-stat+.s-stat{padding-left:8px}
.hp-compact .summary{gap:6px}
.hp-compact .s-stat:first-child .narrow-fault{font-size:10px}
.hp-compact .s-stat .schedule{font-size:11px}
.hp-compact .room-title h2{font-size:24px}
.hp-compact .temp{padding:4px 8px;font-size:13px}
.hp-compact .tile{padding:12px}
.hp-compact .device b{font-size:14px}
.hp-compact .quick{gap:6px}
.hp-compact .quick .pill{padding:0 8px}
.hp-compact .line h3,.hp-compact h3{font-size:17px}
.hp-compact .group .pill{font-size:11px;padding:0 8px}
.hp-compact .legend,.hp-compact .legend strong{font-size:12px}
.hp-compact .legend .inline{gap:4px}
.hp-compact .stepper button{width:35px;height:40px}
.hp-compact .tile.compact{padding:11px}
.hp-compact .tile.compact b{font-size:13px}
.hp-compact .motor .well{display:none}
.hp-compact .motor .device b{font-size:14px}
}
@container compact (max-width:350px){
.hp-compact .frame{width:calc(100% - 22px)}
.hp-compact .well.pine{display:none}
.hp-compact .device b{font-size:13px}
.hp-compact .line h3{font-size:16px}
.hp-compact .group .pill{padding:0 7px}
.hp-compact .tile.compact b{font-size:12px}
.hp-compact .legend svg,.hp-compact .s-stat:nth-child(2)>svg,.hp-compact .s-stat:nth-child(3)>svg{display:none}
.hp-compact .s-stat:nth-child(2)>span,.hp-compact .s-stat:nth-child(3)>span{grid-column:1/3}
.hp-compact .legend,.hp-compact .legend strong{font-size:11px}
.hp-compact .schedule{font-size:10px}
}
@media(prefers-reduced-motion:reduce){.hp-compact *{transition:none!important}}
.hp-compact .lit.failed{background:linear-gradient(110deg,#493134,#392c32);border-color:#ff99985e}
.hp-compact .lit.failed .state{color:#ffd7d5}
.hp-compact .failed-alert{display:flex;align-items:center;justify-content:space-between;border-top:1px solid #ff999830;margin-top:14px;padding-top:13px;gap:12px}
.hp-compact .failed-alert .inline{gap:7px;color:var(--rose);font-size:15px;font-weight:600}
.hp-compact .failed-alert .pill{color:#301e25;background:#ffb8b2;border-color:transparent;font-size:14px}
.hp-compact .schedule.failed{color:var(--rose)}

@container compact (max-width:540px){
.hp-compact .failed-alert .inline{font-size:13px;gap:5px}
.hp-compact .failed-alert .inline svg{width:17px;height:17px}
.hp-compact .failed-alert .pill{font-size:13px;padding:0 10px}
.hp-compact .failed-alert{gap:6px}
}
@container compact (max-width:390px){
.hp-compact .failed-alert .pill{font-size:12px}
.hp-compact .failed-alert .inline{font-size:12px}
.hp-compact .failed-alert .pill svg{display:none}
.hp-compact .schedule.failed{white-space:normal}
}

.hp-compact .line{flex-wrap:wrap}
.hp-compact .device{text-align:left}
.hp-compact .device-title{min-width:0}
.hp-compact .light-info{justify-content:flex-start;flex:1}
.hp-compact [data-room-back]{background:#ffffff0e;height:36px;width:36px;border-radius:12px}
.hp-compact .s-stat{text-align:left;justify-content:start}
.hp-compact .s-stat .narrow-fault{display:none}
.hp-compact .well ha-state-icon{--mdc-icon-size:24px}
.hp-compact .visual .photo img{width:100%;height:100%;object-fit:cover;display:block}
.hp-compact .visual .hpf-room-flat{width:100%;height:100%;min-height:0;padding:0;aspect-ratio:auto;background:transparent}
.hp-compact .visual .hpf-room-flat svg{height:100%;width:100%;max-height:none}
.hp-compact .visual .hpf-room-flat span{display:none}
.hp-compact dialog{border:0;padding:0;overflow:hidden;border-radius:22px;background:#1f1e25;width:min(94vw,115svh);height:min(84vw,92svh);color:var(--text)}
.hp-compact dialog .photo img{object-fit:contain}
.hp-compact dialog .expand{position:absolute;top:12px;right:12px}
.hp-compact dialog::backdrop{background:#121118dc}
.hp-compact .gallery{position:absolute;left:50%;top:12px;transform:translateX(-50%);border-radius:30px;background:#121118ab;display:flex;align-items:center;gap:6px;white-space:nowrap}
.hp-compact .gallery button{width:42px;height:42px;font-size:26px}
.hp-compact .compact-feedback{position:sticky;bottom:12px;border:1px solid var(--line);border-radius:18px;padding:12px 16px;background:#49404ff7;color:white;font-size:14px;width:max-content;max-width:95%;margin:auto;box-shadow:0 10px 38px #0004;pointer-events:none;z-index:3}
.hp-compact .equipment{margin-top:22px;color:var(--muted);--hp-secondary:var(--muted);--hp-line:var(--line);--hp-soft:var(--tile);--hp-ink:var(--text);--hp-paper:#25232c}
.hp-compact .equipment>summary{cursor:pointer;min-height:44px;padding:12px 0;font-size:14px;border-top:1px solid var(--line)}
.hp-compact .equipment .settings{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:8px;margin-bottom:12px}
.hp-compact .equipment .settings button{display:grid;padding:10px;background:var(--tile);border-radius:14px;font-size:12px}
.hp-compact .equipment .settings b{font-size:16px;color:var(--text)}
.hp-compact .equipment .hpf-more{padding:10px;justify-content:start;flex-wrap:wrap;font-size:13px}
.hp-compact .equipment .hpf-media-control button{padding:8px;border:1px solid var(--line);border-radius:12px}
.hp-compact input[type=range]{touch-action:pan-y}
@container compact (min-width:861px){
 .hp-compact .visual{min-height:340px}
 .hp-compact .view-buttons{justify-content:center}
 .hp-compact .view-switch{background:#24212bdd;padding:6px}
 .hp-compact .expand{position:absolute;right:0}
}
@container compact (min-width:861px) and (max-width:1110px){
 .hp-compact .view-buttons{justify-content:space-between}
 .hp-compact .view-buttons .expand{position:static}
 .hp-compact .view-switch button{font-size:12px;padding:0 9px}
 .hp-compact .view-switch button svg{display:none}
}
@container compact (max-width:540px){
 .hp-compact .compact .light-info{flex-wrap:wrap;gap:10px;align-items:flex-start}
 .hp-compact .tile.compact{position:relative}
 .hp-compact .tile.compact .switch{position:absolute;right:11px;top:6px}
 .hp-compact .lights .compact .device-title{width:100%}
 .hp-compact .light-info .device-title b{overflow-wrap:anywhere}
 .hp-compact .scheduled .line{flex-wrap:nowrap}
 .hp-compact .legend{flex-wrap:wrap}
}
@container compact (max-width:370px){
 .hp-compact .view-switch button{padding:0 9px}
 .hp-compact .summary .s-stat:first-child .narrow-fault{display:block!important}
 .hp-compact .device-title b{line-height:1.25}
 .hp-compact .motor .line{flex-wrap:nowrap}
 .hp-compact .view-switch button svg{display:none}
}

/* Context stays visible before the photo or 3D scene, even on a narrow phone. */
.hp-compact .frame header:has(+.room-status){margin-bottom:13px}
.hp-compact .room-status{margin:0 0 18px}
.hp-compact .room-signals{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.hp-compact .room-chip{border-radius:24px;padding:7px 13px;min-height:38px;line-height:1.25;font-size:13px;font-weight:600;background:#ffffff0b;border:1px solid #ffffff1a;color:var(--muted)}
.hp-compact .room-status ha-icon{--mdc-icon-size:18px;width:18px;height:18px;flex-shrink:0;display:grid;place-content:center}
.hp-compact .room-chip:is(.occupied,.ready){background:#233e39;border-color:#487464;color:var(--mint)}
.hp-compact .room-chip:is(.maintenance,.battery){background:#483829;border-color:#926d43;color:var(--gold)}
.hp-compact .room-chip:is(.missing,.priority){background:#482a33;border-color:#9c535c;color:#ffb8b5}
.hp-compact .room-chip[aria-expanded=true]{outline:1px solid currentColor}
.hp-compact .signal-panel{border:1px solid var(--line);border-radius:18px;margin-top:12px;padding:12px 16px 6px;background:var(--tile)}
.hp-compact .signal-panel .line{padding-bottom:10px}
.hp-compact .signal-item{width:100%;display:flex;justify-content:space-between;text-align:left;border-top:1px solid var(--line);min-height:44px;padding:10px 0;font-size:14px;overflow-wrap:anywhere}
.hp-compact .signal-item small{display:block;color:var(--muted);font-size:13px;margin-top:2px}
.hp-compact .missing-count{color:var(--rose);display:block;font-size:12px}
.hp-compact .summary:has(>.s-stat:only-child){justify-content:start}
.hp-compact .s-stat,.hp-compact .title-group,.hp-compact .summary{min-width:0}
.hp-compact .summary .s-stat{overflow-wrap:anywhere}
.hp-compact .summary .s-stat[data-room-summary=covers]>svg{color:var(--blue)}
.hp-compact .lights>.tile:only-child{grid-column:1/-1}
.hp-compact .lights[data-density=dense]{gap:9px;margin-top:12px}
.hp-compact .lights[data-density=dense] .tile.compact{min-height:71px;border-radius:17px;padding:11px 12px;gap:7px}
.hp-compact .lights[data-density=dense] .device b{font-size:14px}
.hp-compact .lights[data-density=dense] .light-info{gap:9px}
.hp-compact .lights[data-density=dense] .well{width:33px;height:33px}
.hp-compact .lights[data-density=dense] .well :is(svg,ha-state-icon){width:20px;height:20px;--mdc-icon-size:20px}
.hp-compact .lights[data-density=dense] .device .state{font-size:12px}
.hp-compact .lights[data-density=dense] .compact.warn{border-color:#b35f65;background:#422b35}
@container compact (max-width:540px){
 .hp-compact .lights[data-density=dense] .tile.compact{min-height:97px}
 .hp-compact .room-chip{padding:7px 10px;font-size:12px}
 .hp-compact .summary .s-stat:not([data-room-summary=lights]):first-child b{grid-column:1/3;grid-row:2}
 .hp-compact .summary .s-stat[data-room-summary=lights]:not(:has(.schedule))>span{grid-column:1/3}
 .hp-compact .summary .s-stat[data-room-summary=lights]:not(:has(.schedule)) .narrow-fault{display:block!important}
}

/* Explicitly ranked sections share one rhythm, including a light block below the motors. */
.hp-compact aside[data-ordered]{display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:18px}
.hp-compact aside[data-ordered]>:is(.room-extras,.shades){margin-top:0}
.hp-compact aside[data-ordered]>.room-extras+.room-extras{margin-top:-8px}

/* Only lights with a dated event or valid schedule get a 24-hour rail. */
.hp-compact .scheduled:has(.day-timer){--bleed:18px;isolation:isolate;overflow:hidden}
.hp-compact .scheduled.lit:has(.day-timer){background:linear-gradient(115deg,#493c2d,#352f2d)}
.hp-compact .day-timer{margin-top:7px}
.hp-compact .timeline{position:relative;isolation:isolate;user-select:none;touch-action:pan-y;margin-bottom:10px}
.hp-compact .day-band{height:66px;position:relative}
.hp-compact .sky-haze{position:absolute;inset:-20px calc(-1 * var(--bleed)) -17px;z-index:-1;pointer-events:none;mask-image:linear-gradient(transparent,black 30%,black 70%,transparent);opacity:.83;background:linear-gradient(to right,#303245,#414369 calc(var(--rise) - 3%),#765462 var(--rise),#806043 calc(var(--rise) + 5%),#806840 calc((var(--rise) + var(--set))/2),#806043 calc(var(--set) - 5%),#765462 var(--set),#414369 calc(var(--set) + 3%),#303245)}
.hp-compact .sky-arc{width:100%;height:100%;position:absolute;inset:0;fill:none;stroke:#ffdda88a;stroke-width:1.25;stroke-dasharray:2 4}
.hp-compact :is(.sky-moon,.sky-sun){position:absolute;top:24%;width:18px;height:18px;transform:translate(-50%,-50%);fill:none;stroke:#ffdb97;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.7}
.hp-compact .sky-moon{top:34%;width:15px;height:15px;stroke:#c3c4fb}
.hp-compact .sky-star{position:absolute;width:2.5px;height:2.5px;border-radius:50%;background:#e2dcfd;opacity:.5}
.hp-compact .sky-edge{position:absolute;top:35%;bottom:16%;border-left:1px dashed #ffdcab80}
.hp-compact .day-band:after{content:'';position:absolute;inset:auto 0 11%;height:3px;background:linear-gradient(to right,#ffffff4a 1px, transparent 1px) left/4.166667% 100%}
.hp-compact .time-rail{position:absolute;top:68%;left:0;right:0;height:7px;background:#1f1c2a99;border-radius:20px;box-shadow:0 1px #ffffff20}
.hp-compact .time-period{position:absolute;top:0;bottom:0;background:var(--gold);border-radius:30px;box-shadow:0 0 18px #ffb4533b}
.hp-compact .time-stop{position:absolute;z-index:1;width:13px;height:13px;border:3px solid var(--gold);border-radius:50%;background:#322b34;transform:translate(50%,-50%);right:0;top:50%;box-shadow:0 0 0 1.5px #3e35449c}
.hp-compact .time-cursor{position:absolute;top:13%;height:80%;background:#fff;width:2px;box-shadow:0 0 4px #1612298c;border-radius:3px;transform:translateX(-1px)}
.hp-compact .time-cursor:before{content:'';width:8px;height:8px;border-radius:50%;background:white;position:absolute;left:50%;top:0;transform:translate(-50%,-50%);box-shadow:0 1px 5px #14102188}
.hp-compact .day-hours{display:flex;justify-content:space-between;font-size:11px;color:#e0dce6;text-shadow:0 0 4px #19151e;letter-spacing:0}
.hp-compact .day-hours span{width:0;display:flex;justify-content:center;white-space:nowrap}
.hp-compact .day-hours span:first-child{justify-content:flex-start}
.hp-compact .day-hours span:last-child{justify-content:flex-end}
.hp-compact .time-info{min-width:0}
.hp-compact .time-info b{gap:7px;color:var(--text);font-size:15px}
.hp-compact .time-info svg{width:16px;height:16px;color:var(--blue)}
.hp-compact .lit .time-info svg,.hp-compact .lit .time-info b{color:#fff4d9}
.hp-compact .time-info small{display:block;color:#c9c4d2;font-size:12.5px;line-height:1.35;margin-top:3px;letter-spacing:0}
.hp-compact .lit .time-info small{color:#e5dac7}
.hp-compact .time-info small span{white-space:nowrap}
.hp-compact .time-info small .forecast-ranges{white-space:normal}
.hp-compact .day-timer .pill{min-height:44px;color:var(--gold);border-color:#ffda8b50;background:#ffda8b0e;flex-shrink:0}
@container compact (max-width:540px){
 .hp-compact .scheduled:has(.day-timer){--bleed:15px}
 .hp-compact .day-band{height:59px}
 .hp-compact .time-info b{font-size:14px}
 .hp-compact .time-info small{font-size:12px}
 .hp-compact .day-timer .pill{padding:0 10px}
}
@container compact (max-width:390px){
 .hp-compact .scheduled:has(.day-timer){--bleed:12px}
 .hp-compact .time-info b{font-size:13px;gap:4px}
 .hp-compact .day-timer .pill{font-size:12px;gap:4px;padding:0 8px}
 .hp-compact .time-info small{font-size:11.5px}
 .hp-compact .day-timer .line{gap:6px}
 .hp-compact .scheduled:has(.day-timer) .well.pine{display:grid}
}

/* The rail is decorative and never intercepts the tile's two touch targets.
   Preserve the same space when a user hides the rail on a scheduled tile. */
.hp-compact .lights[data-density] .tile.brief{--bleed:14px;container:brief / inline-size;position:relative;isolation:isolate;overflow:hidden;min-height:96px;display:flex;align-items:center;padding-block:10px 21px}
.hp-compact .brief>.line{width:100%;flex-wrap:nowrap}
.hp-compact .brief .state{flex-wrap:wrap;row-gap:0}
.hp-compact .brief .until{white-space:nowrap}
.hp-compact .brief .timeline{position:absolute;inset:0 var(--bleed);margin:0;pointer-events:none;z-index:-1}
.hp-compact .brief .day-band{height:100%}
.hp-compact .brief .day-band:after{display:none}
.hp-compact .brief .sky-haze{inset:0 calc(-1 * var(--bleed));mask-image:none;opacity:.72;background:linear-gradient(90deg,#44467591,#595fa98c calc(var(--rise) - 7%),#ce8c575e var(--rise),#f3af6390 calc((var(--rise) + var(--set))/2),#bc846163 var(--set),#645a9d8a calc(var(--set) + 5%),#44467a77)}
.hp-compact .brief .sky-arc{height:calc(100% - 12px);stroke:#ffe2ae99}
.hp-compact .brief .sky-moon{top:16%;width:13px;height:13px}
.hp-compact .brief .sky-sun{top:14%;width:15px;height:15px}
.hp-compact .brief .sky-edge{top:35%;bottom:12px}
.hp-compact .brief :is(.sky-edge,.sky-arc){opacity:.6}
.hp-compact .brief .sky-star{opacity:.3}
.hp-compact .brief .day-band:has(.sky-haze):after{display:block;inset:0 calc(-1 * var(--bleed)) 15px;height:auto;background:radial-gradient(ellipse at 42% 50%,#23202da6,transparent 71%)}
.hp-compact .brief .time-rail{top:auto;bottom:10px;height:3px}
.hp-compact .brief .time-stop{width:10px;height:10px;border-width:2px}
.hp-compact .brief .time-cursor{height:17px;top:auto;bottom:6px}
.hp-compact .brief .time-cursor:before{width:6px;height:6px}
.hp-compact [data-timeline-mode=micro-barre] .time-rail[style]{background:linear-gradient(to right,#898bc0aa calc(var(--rise) - 3%),#d19f6b99 var(--rise),#d19f6b99 var(--set),#898bc0aa calc(var(--set) + 3%));box-shadow:none}
.hp-compact [data-timeline-mode=micro-barre] .time-cursor{height:11px;width:3px;transform:translateX(-50%)}
.hp-compact [data-timeline-mode=micro-barre] .time-cursor:before{display:none}
@container brief (max-width:340px){
 .hp-compact .brief .until span{display:none}
 .hp-compact .brief .state{font-size:12px;gap:3px}
 .hp-compact .brief>.line{gap:4px}
}
@container brief (max-width:230px){
 .hp-compact .brief .light-info{gap:6px}
 .hp-compact .brief .state{font-size:11.5px}
}
@container compact (max-width:540px){
 .hp-compact .lights:has(.brief) .tile.compact{padding-block:7px;min-height:96px;align-content:center}
 .hp-compact .lights:has(.brief) .tile.compact .light-info{gap:4px}
 .hp-compact .lights[data-density] .tile.brief.compact{--bleed:11px;padding-block:4px 17px}
 .hp-compact .lights[data-density] .brief.compact .state{font-size:11.5px;margin-top:2px}
 .hp-compact .brief.compact .sky-moon{display:none}
 .hp-compact .brief.compact .time-cursor{height:12px}
}

/* Keep section order, light actions and timelines intact in spacious mode. */
.hp-compact.hp-spacious aside[data-ordered]{gap:26px}
.hp-compact.hp-spacious .lights[data-density]{gap:14px;margin-top:20px}
.hp-compact.hp-spacious .lights[data-density] .tile{min-height:116px;padding-block:24px}
.hp-compact.hp-spacious .lights[data-density] .tile.brief{padding-block:20px 31px}
.hp-compact.hp-spacious .motor{padding-block:27px 21px}
`;

// src/candidate/home-plan-compact-motors.css
var home_plan_compact_motors_default = "/* Keep the collective presets above the same motors at every card width. */\n.hp-compact .shades:first-child{margin-top:0}\n.hp-compact .shutter-group{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px 8px;margin-top:12px}\n.hp-compact .shutter-group .pill{padding:0 6px;border-radius:15px;gap:4px}\n.hp-compact .shutter-group .stop svg{fill:currentColor;width:15px;height:15px}\n.hp-compact .shutter-group [data-cover-preset]{min-height:36px;border-radius:14px;color:var(--blue);background:#8aaaff12;font-size:13px;font-weight:600}\n.hp-compact .shutter-group [aria-pressed=true]{color:#25232c;background:var(--blue)}\n.hp-compact .shutter-group button[aria-pressed=false]:enabled:hover{background:#8aaaff26}\n.hp-compact .shutter-group+.motions{margin-top:11px}\n.hp-compact .shutter-group+.motions .motor{padding:11px 0 6px}\n.hp-compact .shutter-group+.motions .slider{margin-top:2px}\n.hp-compact .motor .line{flex-wrap:nowrap}\n.hp-compact .motor .stepper{flex-shrink:0}\n.hp-compact .motor .device{flex:1;justify-content:flex-start}\n.hp-compact .motor.offline .state,.hp-compact .shutter-alert{color:var(--rose);font-weight:600}\n.hp-compact .motor.offline .slider{display:none}\n.hp-compact .motor.offline .state svg,.hp-compact .shutter-alert svg{width:15px;height:15px}\n.hp-compact .shutter-alert{font-size:13px;gap:5px}\n@container compact (max-width:440px){\n  .hp-compact .shutter-group{gap:5px}\n  .hp-compact .shutter-group .pill{font-size:12px;padding:0 2px}\n  .hp-compact .shutter-group .pill svg{display:none}\n  .hp-compact .shutter-group [data-cover-preset]{min-height:39px}\n  .hp-compact .motor .well{display:none}\n}\n";

// src/candidate/home-plan-compact-scene.css
var home_plan_compact_scene_default = "/* Keep the scene camera clear of the view selector and device controls. */\n.hp-compact .scene-column {\n  container:scene / inline-size;\n  display:grid;\n  grid-template-columns:minmax(0,1fr);\n  gap:12px;\n  align-content:start;\n  min-width:0;\n  --hp-soft:var(--tile);\n  --hp-line:var(--line);\n  --hp-secondary:var(--muted);\n  --hp-ink:var(--text);\n  --hp-paper:#393641;\n  --hp-amber:var(--gold);\n  --hp-warm:#493e30;\n  --hp-blue:var(--blue);\n  --hp-blue-soft:#384158;\n}\n.hp-compact .scene-column .view-switch {gap:3px;box-shadow:none;background:#ffffff0b}\n.hp-compact .scene-column .view-switch button {\n  flex:1;\n  min-height:40px;\n  padding:0 6px;\n  white-space:nowrap;\n  font-size:clamp(12px,1.3cqw,14px);\n}\n.hp-compact .scene-column .view-switch ha-icon {--mdc-icon-size:18px}\n.hp-compact .scene-column :is(.visual,.scene-loading) {\n  width:100%;\n  height:auto;\n  min-height:280px;\n  max-height:600px;\n  aspect-ratio:1.15;\n}\n.hp-compact .scene-column .view-buttons {justify-content:flex-end}\n.hp-compact .scene-column .view-buttons .expand {position:static}\n.hp-compact .scene-column .scene-loading {\n  display:grid;\n  place-content:center;\n  gap:14px;\n  padding:18px;\n  text-align:center;\n  border-radius:20px;\n  color:var(--muted);\n  background:var(--tile);\n}\n.hp-compact .scene-column .hpf-scene-equipment {\n  margin:0;\n  grid-template-columns:repeat(auto-fit,minmax(min(126px,100%),1fr));\n  gap:7px;\n}\n.hp-compact .scene-column .hpf-scene-equipment:empty {display:none}\n.hp-compact .scene-column .hpf-scene-equipment button {\n  display:grid;\n  padding:7px 10px;\n  text-align:left;\n  border:1px solid var(--line);\n  border-radius:13px;\n  background:var(--tile);\n  font-size:12px;\n}\n.hp-compact .scene-column .hpf-scene-equipment button[aria-pressed=true] {\n  background:var(--hp-blue-soft);\n  color:var(--blue);\n  border-color:var(--blue);\n}\n.hp-compact .scene-column .hpf-scene-control {margin:0;border-color:#b5c7ff70}\n.hp-compact .scene-column .hpf-scene-control-title strong {overflow-wrap:anywhere}\n.hp-compact .scene-column .hpf-scene-control-title button {flex:none;background:var(--hp-paper)}\n.hp-compact .scene-column .hpf-scene-control :is(.hpf-more,.hpf-media-control button) {\n  font-size:12px;\n  padding:6px;\n}\n.hp-compact .scene-column .hpf-scene-control .hpf-media-control button {\n  background:var(--hp-paper);\n  border-radius:10px;\n  flex-wrap:wrap;\n}\n.hp-compact .scene-column .hpf-scene-control .motor {padding:0}\n.hp-compact .scene-column .hpf-scene-control .hpf-media-control strong {overflow-wrap:anywhere}\n.hp-compact .scene-column .hpf-scene-control .hpf-device {text-align:left;background:var(--hp-paper)}\n.hp-compact .scene-column .hpf-scene-control .hpf-device.is-lit {background:var(--hp-warm)}\n.hp-compact .scene-column .hpf-scene-control .hpf-device:disabled {background:#3c2b33;color:var(--rose);opacity:1}\n.hp-compact .scene-column .hpf-scene-control .hpf-brightness input {color:var(--gold);--rail:#ffffff40}\n@container scene (max-width:420px) {\n  .hp-compact .scene-column .view-switch button :is(svg,ha-icon) {display:none}\n  .hp-compact .scene-column .view-switch button {font-size:12px;padding:0 3px}\n}\n";

// src/candidate/home-plan-compact-extras.css
var home_plan_compact_extras_default = "/* Supplemental controls for opt-in compact rooms. */\n.hp-compact .room-extras{\n  --hp-paper:#25232c;--hp-ink:var(--text);--hp-secondary:var(--muted);\n  --hp-soft:var(--tile);--hp-line:var(--line);--hp-blue:var(--blue);\n  display:grid;grid-template-columns:minmax(0,1fr);gap:10px;font-size:14px;\n}\n.hp-compact .room-extras:not(:first-child){margin-top:16px}\n.hp-compact .room-extras :is(b,strong,span,small){overflow-wrap:anywhere;min-width:0}\n.hp-compact .room-extras small{display:block;color:var(--muted);font-size:12px;margin-top:3px}\n.hp-compact .room-extras ha-state-icon{width:21px;height:21px;--mdc-icon-size:21px;color:var(--muted);flex:none}\n.hp-compact .extra-openings{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(126px,100%),1fr));gap:8px}\n.hp-compact .room-extras :is(.extra-contact,.extra-devices,.hpf-media-control,.extra-heating){\n  background:var(--tile);border:1px solid #ffffff10;border-radius:17px;\n}\n.hp-compact .room-extras .extra-contact{\n  padding:10px 12px;text-align:left;justify-content:start;gap:9px;font-size:13px;min-height:58px;\n}\n.hp-compact .extra-contact.closed :is(ha-state-icon,small){color:var(--mint)}\n.hp-compact .extra-contact.open :is(ha-state-icon,small){color:var(--gold)}\n.hp-compact .extra-contact.missing :is(ha-state-icon,small){color:var(--rose)}\n.hp-compact .extra-devices{padding:0 12px}\n.hp-compact .extra-devices .hpf-more{font-size:14px;min-height:50px;gap:10px}\n.hp-compact .extra-devices .hpf-more:last-child{border-bottom:0}\n.hp-compact .extra-devices .hpf-more ha-state-icon{color:var(--blue)}\n.hp-compact .extra-devices .hpf-more span:last-child{font-size:13px}\n.hp-compact .extra-media{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}\n.hp-compact .extra-media .hpf-media-control{padding:9px 10px 9px 13px;gap:10px;margin:0}\n.hp-compact .extra-media .hpf-media-control>ha-state-icon{color:#d8bfff}\n.hp-compact .extra-media .hpf-media-control>span{font-size:14px;gap:0}\n.hp-compact .extra-media .hpf-media-control>button{\n  border:1px solid var(--line);font-size:12px;border-radius:14px;background:#ffffff09;\n}\n.hp-compact .extra-media [data-media-power]{padding:0 12px}\n.hp-compact .room-extras :is(.extra-contact,.extra-devices button,.extra-media button:not(:disabled)):hover{background:#ffffff13}\n.hp-compact .extra-heating>summary{\n  display:flex;align-items:center;gap:10px;cursor:pointer;min-height:60px;padding:10px 14px;list-style:none;\n}\n.hp-compact .extra-heating>summary::-webkit-details-marker{display:none}\n.hp-compact .extra-heating>summary:focus-visible{outline:2px solid var(--blue);outline-offset:3px;border-radius:16px}\n.hp-compact .extra-heating>summary ha-icon:first-child{color:var(--gold)}\n.hp-compact .extra-heating>summary ha-icon:last-child{margin-left:auto}\n.hp-compact .extra-heating[open]>summary ha-icon:last-child{transform:rotate(180deg)}\n.hp-compact .extra-heating .hpf-thermostat{margin:0;border-top:1px solid var(--line);border-radius:0;background:transparent}\n.hp-compact .extra-heating .hpf-thermostat-dial output{text-align:center;font-size:31px}\n.hp-compact .extra-heating .hpf-thermostat-dial{grid-template-columns:44px minmax(0,1fr) 44px}\n.hp-compact .extra-heating .hpf-thermostat-dial button{width:44px;height:44px}\n.hp-compact .extra-heating :is(.hpf-heat-modes,.hpf-heat-presets) button{white-space:normal;overflow-wrap:anywhere}\n.hp-compact .extra-heating [data-floor-climate]{margin:4px 12px 12px}\n/* When expanded, the dial already shows the setpoint and equipment status. */\n.hp-compact aside[data-ordered] .extra-heating[open]>summary{min-height:48px}\n.hp-compact aside[data-ordered] .extra-heating[open]>summary small{display:none}\n.hp-compact aside[data-ordered] .hpf-thermostat{padding:6px 12px 10px}\n.hp-compact aside[data-ordered] .hpf-thermostat-dial button{\n  background:#ffffff0b;border:1px solid var(--line);color:var(--blue);\n}\n.hp-compact aside[data-ordered] .hpf-heat-profiles{margin-top:8px;padding-top:4px}\n.hp-compact aside[data-ordered] .hpf-heat-profiles summary{min-height:44px;font-size:12px}\n.hp-compact aside[data-ordered] .hpf-heat-presets{grid-template-columns:repeat(auto-fit,minmax(min(88px,100%),1fr))}\n.hp-compact aside[data-ordered] .hpf-heat-presets button{font-size:12px}\n@container compact (max-width:540px){\n  .hp-compact .room-extras{gap:8px}\n  .hp-compact .room-extras .extra-contact{padding:9px;gap:7px}\n  .hp-compact .extra-media .hpf-media-control{gap:7px;padding:8px 9px}\n  .hp-compact .extra-media [data-media-power]{padding:0 9px}\n  .hp-compact .extra-media [data-media-power] ha-icon{display:none}\n}\n@container compact (max-width:425px){\n  .hp-compact .extra-contact:last-child:nth-child(odd){grid-column:1/-1}\n  .hp-compact .extra-contact:last-child:nth-child(odd)>span{display:flex;flex:1;align-items:center;justify-content:space-between;gap:6px}\n}\n@container compact (max-width:370px){\n  .hp-compact .extra-media .hpf-media-control>ha-state-icon{display:none}\n  .hp-compact .extra-media .hpf-media-control>span,.hp-compact .extra-devices .hpf-more{font-size:13px}\n}\n";

// src/candidate/home-plan-notices.js
var NOTICE_LEVELS = ["priority", "ready", "battery", "maintenance", "info"];
var RANK = { priority: 0, battery: 1, maintenance: 2, ready: 3, info: 4 };
var noticeOrder = (a3, b3) => (RANK[a3.level] ?? 5) - (RANK[b3.level] ?? 5) || Number(!!b3.critical) - Number(!!a3.critical) || a3.label.localeCompare(b3.label);
var CRITICAL = /* @__PURE__ */ new Set(["smoke", "gas", "moisture", "carbon_monoxide"]);
var BAD = /* @__PURE__ */ new Set(["unknown", "unavailable"]);
var ACTIVE = /* @__PURE__ */ new Set(["on", "playing", "paused", "buffering", "cleaning", "returning"]);
var POSITIVE = /* @__PURE__ */ new Set(["on", "true", "low", "empty", "replace", "required", "error", "fault", "problem"]);
var text2 = (value) => String(value ?? "").toLowerCase();
var known2 = (s6) => !!s6 && s6.state !== "" && !BAD.has(s6.state);
var number = (value) => value !== "" && value !== null && value !== void 0 && Number.isFinite(Number(value)) ? Number(value) : null;
function conditionMatches(condition, getState) {
  const s6 = getState(condition.entity);
  if (!known2(s6)) return null;
  const value = condition.attribute ? s6.attributes?.[condition.attribute] : s6.state;
  if (value === void 0 || value === null || BAD.has(text2(value))) return null;
  if (Array.isArray(condition.states)) return condition.states.some((v3) => text2(v3) === text2(value));
  const n7 = number(value);
  if (condition.below !== void 0 || condition.above !== void 0) return n7 !== null && (condition.below === void 0 || n7 <= condition.below) && (condition.above === void 0 || n7 >= condition.above);
  return POSITIVE.has(text2(value));
}
function isEquipmentActive(s6) {
  if (!known2(s6)) return false;
  const domain = s6.entity_id?.split(".")[0];
  if (domain === "media_player") {
    if (isArtMode(s6)) return false;
    return ["on", "playing", "paused", "buffering"].includes(s6.state);
  }
  if (domain === "fan") return s6.state === "on";
  if (domain === "vacuum") return s6.attributes?.docked !== true && text2(s6.attributes?.docked) !== "true" && ["cleaning", "returning"].includes(s6.state);
  return false;
}
function baseNotice(s6, { opening = false, batteryThreshold = 20 } = {}) {
  if (!s6) return null;
  const cls = s6.attributes?.device_class, domain = s6.entity_id?.split(".")[0];
  if (s6.state === "unavailable" && (CRITICAL.has(cls) || opening)) return { level: "maintenance", kind: "unavailable", detail: "Capteur indisponible", icon: "mdi:connection" };
  if (!known2(s6)) return null;
  if (domain === "binary_sensor" && CRITICAL.has(cls) && s6.state === "on") return { level: "priority", kind: cls, critical: true, detail: { smoke: "Fumée détectée", moisture: "Fuite d’eau détectée", gas: "Gaz détecté", carbon_monoxide: "Monoxyde de carbone détecté" }[cls], icon: { smoke: "mdi:smoke-detector-alert", moisture: "mdi:water-alert", gas: "mdi:gas-cylinder", carbon_monoxide: "mdi:molecule-co" }[cls] };
  if (opening && s6.state === "on") return { level: "priority", kind: "opening", detail: "Ouvrant ouvert", icon: "mdi:door-open" };
  if (cls === "battery") {
    const n7 = number(s6.state), low = domain === "binary_sensor" ? s6.state === "on" : n7 !== null ? n7 <= batteryThreshold : ["low", "very_low", "critical", "empty", "replace"].includes(text2(s6.state));
    if (low) return { level: "battery", kind: "battery", detail: n7 !== null ? `Pile faible · ${n7} %` : "Pile faible", icon: "mdi:battery-alert-variant-outline" };
  }
  if (domain === "binary_sensor" && ["problem", "tamper", "safety"].includes(cls) && s6.state === "on") return { level: "maintenance", kind: cls === "tamper" ? "tamper" : "fault", detail: cls === "tamper" ? "Autoprotection à vérifier" : "Défaut à vérifier", icon: "mdi:wrench-outline" };
  if (domain === "sensor" && cls === "enum" && s6.state === "finished" && s6.attributes.options?.includes("finished")) return { level: "ready", kind: "finished", detail: "Cycle terminé · à récupérer", icon: "mdi:check-circle-outline" };
  if (isEquipmentActive(s6)) return { level: "info", kind: "activity", detail: domain === "vacuum" ? "Nettoyage en cours" : domain === "fan" ? "En fonctionnement" : "En service", icon: domain === "vacuum" ? "mdi:robot-vacuum" : domain === "fan" ? "mdi:fan" : "mdi:television" };
  return null;
}
function ruleNotice(rule, getState) {
  if (rule.level === "ignore") return null;
  const equipment2 = getState(rule.entity);
  if (rule.level === "info" && rule.entity?.startsWith("vacuum.") && (!known2(equipment2) || ["docked", "charging"].includes(equipment2.state) || equipment2.attributes?.docked === true || text2(equipment2.attributes?.docked) === "true")) return null;
  const source2 = rule.state_entity || rule.entity;
  if (rule.level === "info" && source2.startsWith("media_player.") && isArtMode(getState(source2))) return null;
  const condition = { ...rule, entity: source2 };
  if (rule.states === void 0 && rule.below === void 0 && rule.above === void 0) condition.states = rule.level === "info" ? [...ACTIVE] : [...POSITIVE];
  if (conditionMatches(condition, getState) !== true) return null;
  if (rule.unless && conditionMatches(rule.unless, getState) !== false) return null;
  const sourceState = getState(source2), value = rule.attribute ? sourceState?.attributes?.[rule.attribute] : sourceState?.state;
  const numericDetail = rule.below !== void 0 || rule.above !== void 0 ? ` · ${value}${sourceState?.attributes?.unit_of_measurement ? " " + sourceState.attributes.unit_of_measurement : ""}` : "";
  return { level: rule.level || "maintenance", kind: rule.kind || rule.id, detail: (rule.message || rule.label || "À vérifier") + numericDetail, icon: rule.icon || (rule.level === "info" ? "mdi:power" : rule.level === "priority" ? "mdi:alert-circle-outline" : "mdi:wrench-outline"), critical: rule.critical === true || rule.level === "priority" && CRITICAL.has(sourceState?.attributes?.device_class) };
}
function buildNotices({ states = {}, registry = {}, rooms = [], apertures = [], rules = [], scope = "plan", excludedAreas = [], excludedEntities = [], openingEntities = [], planFloor = "", getState = (id) => states[id] }) {
  const entities = registry.entities || {}, devices = registry.devices || {}, areas = registry.areas || {}, floors = registry.floors || {};
  const areaOf = (id) => {
    const e6 = entities[id];
    return e6?.area_id || devices[e6?.device_id]?.area_id || "";
  };
  const directRooms = /* @__PURE__ */ new Map();
  for (const r6 of rooms) for (const id of r6.entity_ids || []) if (!directRooms.has(id)) directRooms.set(id, r6);
  const location2 = (id, rule = {}) => {
    const areaId = areaOf(id), room = rooms.find((r6) => r6.id === rule.room) || rooms.find((r6) => areaId && r6.area_id === areaId) || directRooms.get(id), area = areas[areaId] || areas[room?.area_id], floorId = area?.floor_id || "", floor = floors[floorId];
    return { room: room?.id || areaId || "unassigned", room_name: room?.name || area?.name || "Pièce non renseignée", area_id: areaId || room?.area_id || "", floor_id: floorId || (room ? "plan" : "unassigned"), floor_name: floor?.name || (room ? planFloor : "Niveau non renseigné") };
  };
  const openings = new Set([...apertures.map((a3) => a3.opening_entity), ...openingEntities].filter(Boolean));
  const overrides = new Set(rules.flatMap((r6) => [r6.entity, ...r6.aliases || []]));
  const wanted = /* @__PURE__ */ new Set([...directRooms.keys(), ...openings]);
  const planAreas = new Set(rooms.map((r6) => r6.area_id).filter(Boolean));
  for (const e6 of Object.values(entities)) {
    if (e6.disabled_by || e6.hidden_by) continue;
    const area = areaOf(e6.entity_id), s6 = states[e6.entity_id], cls = s6?.attributes?.device_class, domain = e6.entity_id.split(".")[0];
    if (!s6 && ["sensor", "binary_sensor"].includes(domain)) {
      getState(e6.entity_id);
      continue;
    }
    if (scope !== "home" && !planAreas.has(area)) continue;
    if (excludedAreas.includes(area) || !area && !CRITICAL.has(cls)) continue;
    if (["media_player", "fan", "vacuum"].includes(domain) || domain === "binary_sensor" && (CRITICAL.has(cls) || ["battery", "problem", "tamper", "safety"].includes(cls)) || domain === "sensor" && (cls === "battery" || cls === "enum" && s6?.attributes?.options?.includes("finished"))) wanted.add(e6.entity_id);
  }
  const result = /* @__PURE__ */ new Map();
  const add = (id, notice, rule = {}) => {
    if (!notice || excludedEntities.includes(id)) return;
    const loc = location2(id, rule);
    if (excludedAreas.includes(loc.area_id)) return;
    const deviceId = entities[id]?.device_id || "", device = devices[deviceId], key = (rule.group || deviceId || id) + "|" + notice.kind;
    const item = { ...notice, key, entity: id, entities: [id], device_id: deviceId, equipment_key: rule.equipment_group || deviceId || rule.group || id, equipment_entity: rule.equipment_entity, equipment_icon: rule.equipment_icon, label: rule.label || device?.name_by_user || device?.name || states[id]?.attributes?.friendly_name || id, details: [notice.detail], location: loc };
    const previous = result.get(key);
    if (previous) {
      previous.entities = [.../* @__PURE__ */ new Set([...previous.entities, id])];
      previous.details = [.../* @__PURE__ */ new Set([...previous.details, notice.detail])];
      previous.critical ||= item.critical;
      if (noticeOrder(item, previous) < 0) {
        previous.level = item.level;
        previous.entity = id;
        previous.icon = item.icon;
      }
    } else result.set(key, item);
  };
  for (const id of wanted) {
    if (overrides.has(id) || excludedEntities.includes(id)) continue;
    const s6 = getState(id);
    add(id, baseNotice(s6, { opening: openings.has(id) }));
  }
  const evaluated = rules.map((rule) => ({ rule, item: ruleNotice(rule, getState) }));
  const specificActive = new Set(evaluated.filter(({ rule, item }) => item && !rule.fallback_for?.length).map(({ rule }) => rule.id));
  for (const { rule, item } of evaluated) {
    if (scope !== "home" && (areaOf(rule.entity) || rule.room) && !wanted.has(rule.entity) && !planAreas.has(areaOf(rule.entity)) && !rooms.some((r6) => r6.id === rule.room)) continue;
    if (rule.fallback_for?.some((id) => specificActive.has(id))) continue;
    add(rule.entity, item, rule);
  }
  return [...result.values()].sort(noticeOrder);
}
function groupEquipmentNotices(notices) {
  const groups = /* @__PURE__ */ new Map();
  for (const n7 of [...notices].sort(noticeOrder)) {
    const key = n7.equipment_key || n7.device_id || n7.entity;
    if (!groups.has(key)) groups.set(key, { key, label: n7.label, entity: n7.entity, device_id: n7.device_id, location: n7.location, level: n7.level, critical: n7.critical, icon: n7.icon, equipment_entity: n7.equipment_entity, equipment_icon: n7.equipment_icon, notices: [], entities: [] });
    const g2 = groups.get(key);
    g2.equipment_entity ||= n7.equipment_entity;
    g2.equipment_icon ||= n7.equipment_icon;
    g2.notices.push(n7);
    g2.entities = [.../* @__PURE__ */ new Set([...g2.entities, ...n7.entities])];
  }
  return [...groups.values()];
}

// src/candidate/home-plan-room-lighting.js
var clamp = (v3, a3 = 0, b3 = 1) => Math.max(a3, Math.min(b3, v3));
var finite = (v3) => typeof v3 === "number" && Number.isFinite(v3);
var mix = (a3, b3, t6) => a3.map((v3, i7) => v3 + (b3[i7] - v3) * t6);
var smooth = (a3, b3, v3) => {
  const t6 = clamp((v3 - a3) / (b3 - a3));
  return t6 * t6 * (3 - 2 * t6);
};
function lightLevel(state) {
  return state?.state === "on" ? finite(state.attributes?.brightness) ? clamp(state.attributes.brightness / 255) : 1 : 0;
}
function lightColor(state) {
  const a3 = state?.attributes || {};
  if (Array.isArray(a3.rgb_color) && a3.rgb_color.length === 3 && a3.rgb_color.every(finite)) return a3.rgb_color.map((v3) => clamp(v3 / 255));
  if (finite(a3.color_temp_kelvin)) return mix([1, 0.6, 0.31], [0.78, 0.87, 1], clamp((a3.color_temp_kelvin - 2e3) / 4500));
  if (Array.isArray(a3.hs_color) && a3.hs_color.length === 2 && a3.hs_color.every(finite)) {
    const h5 = (a3.hs_color[0] % 360 + 360) % 360 / 60, s6 = clamp(a3.hs_color[1] / 100), x2 = 1 - Math.abs(h5 % 2 - 1), rgb = h5 < 1 ? [1, x2, 0] : h5 < 2 ? [x2, 1, 0] : h5 < 3 ? [0, 1, x2] : h5 < 4 ? [0, x2, 1] : h5 < 5 ? [x2, 0, 1] : [1, 0, x2];
    return rgb.map((v3) => 1 - s6 + s6 * v3);
  }
  return [1, 0.87, 0.68];
}
function coverOpening(state) {
  if (!state || ["unknown", "unavailable"].includes(state.state)) return null;
  const p4 = state.attributes?.current_position;
  if (finite(p4) && p4 >= 0 && p4 <= 100) return p4 / 100;
  return state.state === "closed" ? 0 : state.state === "open" ? 1 : null;
}
function solarDaylight(sun2) {
  if (!sun2 || !["above_horizon", "below_horizon"].includes(sun2.state)) return { known: false, level: 0.55, label: "Ambiance" };
  const elevation = sun2.attributes?.elevation, level = finite(elevation) ? smooth(-6, 12, elevation) : sun2.state === "above_horizon" ? 1 : 0;
  return { known: true, level, label: level < 0.08 ? "Nuit" : level < 0.8 ? "Crépuscule" : "Jour" };
}
function worldPoint(o9, offset) {
  const angle = (o9.rotation || 0) * Math.PI / 180;
  return [o9.at[0] + offset[0] * Math.cos(angle) + offset[2] * Math.sin(angle), o9.at[1] + offset[1], o9.at[2] - offset[0] * Math.sin(angle) + offset[2] * Math.cos(angle)];
}
var TYPES = /* @__PURE__ */ new Set(["ring", "lamp", "lines", "blocks", "backlight", "desk", "led-strip"]);
function roomLighting(scene, signals = {}, environment = {}) {
  const solar = solarDaylight(environment.sun), windows = scene.objects.filter((o9) => o9.type === "window");
  let area = 0, transmission = 0;
  const daylight3 = [];
  for (const o9 of windows) {
    const weight = o9.size[0] * o9.size[1], opening2 = o9.cover ? coverOpening(signals[o9.cover]) : 1, pass = opening2 ?? 0.55;
    area += weight;
    transmission += pass * weight;
    daylight3.push({ key: "window", kind: "daylight", at: worldPoint(o9, [0, 0, 0.2]), rgb: [1, 0.94, 0.81], intensity: solar.level * pass * 0.72, radius: Math.max(...scene.size) * 0.9 });
  }
  const opening = area ? transmission / area : 1, admitted = solar.level * (0.1 + 0.9 * opening), ambientStrength = 0.23 + 0.38 * admitted;
  const ambient = mix([0.61, 0.72, 1], [1, 0.98, 0.94], solar.level).map((v3) => v3 * ambientStrength), direct = 0.065 + 0.32 * solar.level * opening;
  const grouped = /* @__PURE__ */ new Map();
  for (const o9 of scene.objects) {
    if (!o9.bind || !TYPES.has(o9.type)) continue;
    const s6 = signals[o9.bind];
    if (s6?.entity_id && !s6.entity_id.startsWith("light.")) continue;
    if (!lightLevel(s6)) continue;
    const offset = o9.type === "lamp" ? [0, 0.44, -0.05] : o9.type === "desk" ? [0, 0.9, 0] : [0, 0, 0.09], at = worldPoint(o9, offset), profile = o9.type === "ring" ? { radius: 3.2, power: 1.45 } : o9.type === "lamp" || o9.type === "desk" ? { radius: 2.2, power: 1.1 } : { radius: 1.9, power: 1 };
    const group = grouped.get(o9.bind);
    if (group) {
      group.points.push(at);
      group.radius = Math.max(group.radius, profile.radius);
      group.power = Math.max(group.power, profile.power);
    } else grouped.set(o9.bind, { points: [at], ...profile });
  }
  for (const h5 of scene.hotspots) {
    const s6 = signals[h5.key];
    if (grouped.has(h5.key) || !s6?.entity_id?.startsWith("light.") || !lightLevel(s6)) continue;
    const o9 = h5.object && scene.objects.find((o10) => o10.id === h5.object), at = o9 ? worldPoint(o9, h5.offset || [0, 0, 0]) : h5.at;
    grouped.set(h5.key, { points: [at], radius: 2.1, power: 0.85 });
  }
  const lamps = [...grouped].map(([key, g2]) => ({ key, kind: "lamp", at: g2.points[0].map((_2, i7) => g2.points.reduce((sum, p4) => sum + p4[i7], 0) / g2.points.length), rgb: lightColor(signals[key]), radius: g2.radius, intensity: g2.power * lightLevel(signals[key]) ** 0.85 * (1 + 0.65 * (1 - admitted)) }));
  const sources = [...daylight3.filter((s6) => s6.intensity > 1e-3).slice(0, 2), ...lamps.sort((a3, b3) => b3.intensity - a3.intensity)].slice(0, 8);
  const background = mix([21, 32, 49], [232, 232, 224], clamp(admitted * 0.88 + lamps.reduce((sum, l4) => sum + l4.intensity, 0) * 0.045));
  return { daylight: solar.level, opening, label: solar.label, solarKnown: solar.known, ambient, direct, sources, background: background.map(Math.round) };
}
function roomRenderSize(width, height, dpr = 1, fine = false, maxSize = 4096) {
  const pixels = fine ? 26e5 : 12e5, target = fine ? Math.max(1.5, Math.min(dpr * 1.25, 2.5)) : Math.min(dpr, 2), ratio = Math.min(target, Math.sqrt(pixels / Math.max(1, width * height)), maxSize / Math.max(1, width, height));
  return { width: Math.max(1, Math.floor(width * ratio)), height: Math.max(1, Math.floor(height * ratio)), ratio, shadowSize: Math.min(fine ? 2048 : 1024, maxSize) };
}

// src/candidate/home-plan-room-scene.js
var clamp2 = (v3, a3, b3) => Math.max(a3, Math.min(b3, v3));
var hex = (h5) => /^#[0-9a-f]{6}$/i.test(h5 || "") ? [1, 3, 5].map((i7) => parseInt(h5.slice(i7, i7 + 2), 16) / 255) : [0.8, 0.8, 0.8];
var sub = (a3, b3) => a3.map((v3, i7) => v3 - b3[i7]);
var dot = (a3, b3) => a3.reduce((s6, v3, i7) => s6 + v3 * b3[i7], 0);
var cross = (a3, b3) => [a3[1] * b3[2] - a3[2] * b3[1], a3[2] * b3[0] - a3[0] * b3[2], a3[0] * b3[1] - a3[1] * b3[0]];
var norm = (a3) => {
  const n7 = Math.hypot(...a3) || 1;
  return a3.map((v3) => v3 / n7);
};
function multiply(a3, b3) {
  const r6 = new Float32Array(16);
  for (let c6 = 0; c6 < 4; c6++) for (let row = 0; row < 4; row++) for (let k2 = 0; k2 < 4; k2++) r6[c6 * 4 + row] += a3[k2 * 4 + row] * b3[c6 * 4 + k2];
  return r6;
}
function lookAt(eye, target) {
  const z2 = norm(sub(eye, target)), x2 = norm(cross([0, 1, 0], z2)), y3 = cross(z2, x2);
  return new Float32Array([x2[0], y3[0], z2[0], 0, x2[1], y3[1], z2[1], 0, x2[2], y3[2], z2[2], 0, -dot(x2, eye), -dot(y3, eye), -dot(z2, eye), 1]);
}
function ortho(w2, h5, near = 0.1, far = 60) {
  return new Float32Array([2 / w2, 0, 0, 0, 0, 2 / h5, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);
}
function project(p4, m3) {
  const x2 = p4[0], y3 = p4[1], z2 = p4[2], w2 = m3[3] * x2 + m3[7] * y3 + m3[11] * z2 + m3[15];
  return [(m3[0] * x2 + m3[4] * y3 + m3[8] * z2 + m3[12]) / w2, (m3[1] * x2 + m3[5] * y3 + m3[9] * z2 + m3[13]) / w2];
}
function validateRoomScene(scene) {
  if (!scene || scene.version !== 1 || !Array.isArray(scene.size) || scene.size.length !== 2 || scene.size.some((n7) => !Number.isFinite(n7) || n7 < 1 || n7 > 20)) throw Error("Dimensions de la pièce invalides.");
  if (!Array.isArray(scene.objects) || scene.objects.length > 120 || !Array.isArray(scene.hotspots) || scene.hotspots.length > 30) throw Error("Modèle de pièce trop complexe.");
  const kinds = /* @__PURE__ */ new Set(["box", "bed", "sofa", "desk", "chair", "dresser", "wardrobe", "tv", "pc", "window", "door", "radiator", "lines", "blocks", "ring", "collection", "poster", "slope", "camera", "lamp", "backlight", "floor-heat", "monitor", "wardrobe-inset", "led-strip", "shelf", "tower-fan", "console"]);
  for (const o9 of scene.objects) {
    if (!kinds.has(o9.type) || !Array.isArray(o9.at) || o9.at.length !== 3 || o9.at.some((x2) => !Number.isFinite(x2) || Math.abs(x2) > 25) || !Array.isArray(o9.size) || o9.size.length !== 3 || o9.size.some((x2) => !Number.isFinite(x2) || x2 <= 0 || x2 > 20) || o9.rotation !== void 0 && !Number.isFinite(o9.rotation)) throw Error("Objet de pièce invalide.");
  }
  if (scene.outline && (!Array.isArray(scene.outline) || scene.outline.length < 3 || scene.outline.length > 32 || scene.outline.some((p4) => !Array.isArray(p4) || p4.length !== 2 || p4.some((n7) => !Number.isFinite(n7) || Math.abs(n7) > 20)))) throw Error("Contour de pièce invalide.");
  for (const o9 of scene.objects) {
    if (o9.wallNormal && (!Array.isArray(o9.wallNormal) || o9.wallNormal.length !== 2 || o9.wallNormal.some((v3) => !Number.isFinite(v3) || Math.abs(v3) > 1) || Math.hypot(...o9.wallNormal) < 0.5)) throw Error("Orientation de mur invalide.");
    if (o9.segments && (!Array.isArray(o9.segments) || o9.segments.length > 60 || o9.segments.some((a3) => !Array.isArray(a3) || a3.length !== 2 || a3.some((p4) => !Array.isArray(p4) || p4.length !== 2 || p4.some((v3) => !Number.isFinite(v3) || Math.abs(v3) > 10))))) throw Error("Segments lumineux invalides.");
    if (o9.panels && (!Array.isArray(o9.panels) || o9.panels.length > 40 || o9.panels.some((a3) => !Array.isArray(a3) || a3.length !== 4 || a3.some((v3) => !Number.isFinite(v3) || Math.abs(v3) > 10) || a3[2] <= 0 || a3[3] <= 0))) throw Error("Panneaux lumineux invalides.");
    if (o9.openRight !== void 0 && typeof o9.openRight !== "boolean") throw Error("Piètement de bureau invalide.");
    if (o9.screen !== void 0 && typeof o9.screen !== "boolean") throw Error("Option écran invalide.");
  }
  for (const o9 of scene.objects) {
    if (o9.lamp_style !== void 0 && !["standard", "photography", "clip"].includes(o9.lamp_style)) throw Error("Style de lampe invalide.");
    if (o9.joycon_colors !== void 0 && (!Array.isArray(o9.joycon_colors) || o9.joycon_colors.length !== 2 || o9.joycon_colors.some((c6) => !/^#[0-9a-f]{6}$/i.test(c6)))) throw Error("Couleurs de console invalides.");
    for (const key of ["columns", "rows"]) if (o9[key] !== void 0 && (!Number.isInteger(o9[key]) || o9[key] < 1 || o9[key] > 6)) throw Error("Compartiments de meuble invalides.");
    if (o9.variant !== void 0 && !["ps5", "switch"].includes(o9.variant)) throw Error("Console invalide.");
    if (o9.backed_columns !== void 0 && (!Array.isArray(o9.backed_columns) || o9.backed_columns.length > 6 || o9.backed_columns.some((v3) => !Number.isInteger(v3) || v3 < 0 || v3 >= (o9.columns || 3)))) throw Error("Colonnes de fond invalides.");
    if (o9.backed !== void 0 && typeof o9.backed !== "boolean") throw Error("Fond de meuble invalide.");
    if (o9.empty_cells !== void 0 && (!Array.isArray(o9.empty_cells) || o9.empty_cells.length > 36 || o9.empty_cells.some((p4) => !Array.isArray(p4) || p4.length !== 2 || p4.some((v3, i7) => !Number.isInteger(v3) || v3 < 0 || v3 >= (i7 === 0 ? o9.columns || 3 : o9.rows || 4))))) throw Error("Case de meuble invalide.");
    if (o9.headboard !== void 0 && typeof o9.headboard !== "boolean") throw Error("Tête de lit invalide.");
    if (o9.design !== void 0 && !["wanted", "manga"].includes(o9.design)) throw Error("Décor invalide.");
  }
  if (scene.camera?.zoom !== void 0 && (!Number.isFinite(scene.camera.zoom) || scene.camera.zoom < 0.7 || scene.camera.zoom > 2.6)) throw Error("Zoom initial invalide.");
  if (scene.camera?.fit !== void 0 && typeof scene.camera.fit !== "boolean") throw Error("Adaptation du cadrage invalide.");
  const objectIds = /* @__PURE__ */ new Set();
  for (const o9 of scene.objects) {
    if (o9.id && (typeof o9.id !== "string" || objectIds.has(o9.id))) throw Error("Identifiant d’objet invalide.");
    if (o9.id) objectIds.add(o9.id);
  }
  const seen = /* @__PURE__ */ new Set();
  for (const h5 of scene.hotspots) {
    if (typeof h5.key !== "string" || seen.has(h5.key) || !Array.isArray(h5.at) || h5.at.length !== 3 || h5.at.some((n7) => !Number.isFinite(n7) || Math.abs(n7) > 25)) throw Error("Repère de pièce invalide.");
    if (h5.states && (!Array.isArray(h5.states) || h5.states.length > 20 || h5.states.some((v3) => typeof v3 !== "string" || v3.length > 80))) throw Error("États actifs invalides.");
    if (h5.plan !== void 0 && (!Array.isArray(h5.plan) || h5.plan.length !== 2 || h5.plan.some((v3) => !Number.isFinite(v3) || Math.abs(v3) > 25))) throw Error("Position 2D de repère invalide.");
    seen.add(h5.key);
  }
  return scene;
}
function sceneActive(scene, signals, key) {
  const states = scene?.hotspots?.find((h5) => h5.key === key)?.states || ["on", "playing", "paused", "buffering"];
  return states.includes(signals?.[key]?.state);
}
function roomAnchor(scene, h5) {
  const o9 = h5.object && scene.objects.find((o10) => o10.id === h5.object);
  if (!o9) return h5.at;
  const a3 = (o9.rotation || 0) * Math.PI / 180, p4 = h5.offset || [0, 0, 0];
  return [o9.at[0] + p4[0] * Math.cos(a3) + p4[2] * Math.sin(a3), o9.at[1] + p4[1], o9.at[2] - p4[0] * Math.sin(a3) + p4[2] * Math.cos(a3)];
}
function roomPlanAnchor(scene, h5) {
  const p4 = roomAnchor(scene, h5);
  return h5.plan || [p4[0], p4[2]];
}
function triangulate(points) {
  const ids = points.map((_2, i7) => i7), tri = [], area = points.reduce((s6, a3, i7) => {
    const b3 = points[(i7 + 1) % points.length];
    return s6 + a3[0] * b3[1] - b3[0] * a3[1];
  }, 0), sign = area >= 0 ? 1 : -1;
  const cross2 = (a3, b3, c6) => (b3[0] - a3[0]) * (c6[1] - a3[1]) - (b3[1] - a3[1]) * (c6[0] - a3[0]);
  let guard = points.length ** 2;
  while (ids.length > 3 && guard-- > 0) {
    let cut = false;
    for (let j2 = 0; j2 < ids.length; j2++) {
      const a3 = ids[(j2 + ids.length - 1) % ids.length], b3 = ids[j2], c6 = ids[(j2 + 1) % ids.length];
      if (sign * cross2(points[a3], points[b3], points[c6]) <= 0) continue;
      const inside = ids.some((k2) => k2 !== a3 && k2 !== b3 && k2 !== c6 && [cross2(points[a3], points[b3], points[k2]), cross2(points[b3], points[c6], points[k2]), cross2(points[c6], points[a3], points[k2])].every((v3) => v3 * sign >= 0));
      if (inside) continue;
      tri.push([a3, b3, c6]);
      ids.splice(j2, 1);
      cut = true;
      break;
    }
    if (!cut) break;
  }
  if (ids.length === 3) tri.push([...ids]);
  return tri;
}
var Mesh = class {
  constructor() {
    this.vertices = [];
    this.origin = [0, 0, 0];
    this.angle = 0;
    this.objectId = 0;
    this.wall = [0, 0];
  }
  vertex(p4, n7, c6, material = 0, uv = [0, 0]) {
    const co = Math.cos(this.angle), si = Math.sin(this.angle), q = [p4[0] * co + p4[2] * si, p4[1], -p4[0] * si + p4[2] * co], nn = [n7[0] * co + n7[2] * si, n7[1], -n7[0] * si + n7[2] * co];
    this.vertices.push(...q.map((v3, i7) => v3 + this.origin[i7]), ...nn, ...hex(c6), material, this.objectId, ...uv, ...this.wall);
  }
  beam(a3, b3, width, depth, color, mat = 0) {
    const dx = b3[0] - a3[0], dy = b3[1] - a3[1], length = Math.hypot(dx, dy);
    if (length < 1e-3) return;
    const nx = -dy / length * width / 2, ny = dx / length * width / 2, p4 = [[a3[0] + nx, a3[1] + ny, depth / 2], [b3[0] + nx, b3[1] + ny, depth / 2], [b3[0] - nx, b3[1] - ny, depth / 2], [a3[0] - nx, a3[1] - ny, depth / 2]];
    this.face(...p4, color, mat);
    const back = p4.map((q) => [q[0], q[1], -depth / 2]);
    this.face(...[...back].reverse(), color, mat);
    for (let i7 = 0; i7 < 4; i7++) this.face(p4[i7], back[i7], back[(i7 + 1) % 4], p4[(i7 + 1) % 4], color, mat);
  }
  panel(x2, y3, z2, w2, h5, color, mat = 0, back = false) {
    const p4 = [[x2 - w2 / 2, y3 - h5 / 2, z2], [x2 + w2 / 2, y3 - h5 / 2, z2], [x2 + w2 / 2, y3 + h5 / 2, z2], [x2 - w2 / 2, y3 + h5 / 2, z2]], uv = back ? [[1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const k2 of [0, 1, 2, 0, 2, 3]) this.vertex(p4[k2], [0, 0, back ? -1 : 1], color, mat, uv[k2]);
  }
  face(a3, b3, c6, d3, color, mat = 0) {
    const n7 = norm(cross(sub(b3, a3), sub(c6, a3)));
    for (const p4 of [a3, b3, c6, a3, c6, d3]) this.vertex(p4, n7, color, mat);
  }
  box(x2, y3, z2, w2, h5, d3, c6, r6 = 0, mat = 0) {
    const half = [w2 / 2, h5 / 2, d3 / 2], center = [x2, y3, z2];
    if (!r6) {
      const p4 = (a3, b3, c7) => [x2 + a3 * w2 / 2, y3 + b3 * h5 / 2, z2 + c7 * d3 / 2];
      this.face(p4(-1, -1, 1), p4(1, -1, 1), p4(1, 1, 1), p4(-1, 1, 1), c6, mat);
      this.face(p4(1, -1, -1), p4(-1, -1, -1), p4(-1, 1, -1), p4(1, 1, -1), c6, mat);
      this.face(p4(-1, -1, -1), p4(-1, -1, 1), p4(-1, 1, 1), p4(-1, 1, -1), c6, mat);
      this.face(p4(1, -1, 1), p4(1, -1, -1), p4(1, 1, -1), p4(1, 1, 1), c6, mat);
      this.face(p4(-1, 1, 1), p4(1, 1, 1), p4(1, 1, -1), p4(-1, 1, -1), c6, mat);
      this.face(p4(-1, -1, -1), p4(1, -1, -1), p4(1, -1, 1), p4(-1, -1, 1), c6, mat);
      return;
    }
    r6 = Math.min(r6, ...half);
    const steps = 5;
    for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) for (let i7 = 0; i7 < steps; i7++) for (let j2 = 0; j2 < steps; j2++) {
      const point = (u5, v3) => {
        const raw = [0, 0, 0], a3 = (axis + 1) % 3, b3 = (axis + 2) % 3;
        raw[axis] = sign * half[axis];
        raw[a3] = (u5 * 2 - 1) * half[a3];
        raw[b3] = (v3 * 2 - 1) * half[b3];
        const inner = raw.map((x3, k2) => clamp2(x3, -half[k2] + r6, half[k2] - r6)), n7 = norm(sub(raw, inner));
        return { p: inner.map((x3, k2) => x3 + n7[k2] * r6 + center[k2]), n: n7 };
      };
      const p4 = [point(i7 / steps, j2 / steps), point((i7 + 1) / steps, j2 / steps), point((i7 + 1) / steps, (j2 + 1) / steps), point(i7 / steps, (j2 + 1) / steps)];
      for (const k2 of sign === 1 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) this.vertex(p4[k2].p, p4[k2].n, c6, mat);
    }
  }
  cylinder(x2, y3, z2, r6, h5, color, segments = 24) {
    for (let i7 = 0; i7 < segments; i7++) {
      const a3 = i7 / segments * Math.PI * 2, b3 = (i7 + 1) / segments * Math.PI * 2, pa = [x2 + Math.cos(a3) * r6, y3 - h5 / 2, z2 + Math.sin(a3) * r6], pb = [x2 + Math.cos(b3) * r6, y3 - h5 / 2, z2 + Math.sin(b3) * r6], pc3 = [pb[0], y3 + h5 / 2, pb[2]], pd = [pa[0], y3 + h5 / 2, pa[2]];
      this.face(pa, pb, pc3, pd, color);
      this.face([x2, y3 + h5 / 2, z2], pd, pc3, [x2, y3 + h5 / 2, z2], color);
      this.face([x2, y3 - h5 / 2, z2], pb, pa, [x2, y3 - h5 / 2, z2], color);
    }
  }
  ring(x2, y3, z2, r6, t6, color, material = 0) {
    for (let i7 = 0; i7 < 48; i7++) {
      const a3 = i7 / 48 * Math.PI * 2, b3 = (i7 + 1) / 48 * Math.PI * 2;
      this.face([x2 + Math.cos(a3) * (r6 - t6), y3, z2 + Math.sin(a3) * (r6 - t6)], [x2 + Math.cos(a3) * r6, y3, z2 + Math.sin(a3) * r6], [x2 + Math.cos(b3) * r6, y3, z2 + Math.sin(b3) * r6], [x2 + Math.cos(b3) * (r6 - t6), y3, z2 + Math.sin(b3) * (r6 - t6)], color, material);
    }
  }
};
function furnish(mesh, o9, signals, scene) {
  const [w2, h5, d3] = o9.size, c6 = o9.color || "#ddd9d1", s6 = signals[o9.bind], on = sceneActive(scene, signals, o9.bind), glow = on ? "#" + lightColor(s6).map((v3) => Math.round(clamp2(v3 * (0.35 + 0.65 * lightLevel(s6)), 0, 1) * 255).toString(16).padStart(2, "0")).join("") : "#9da4a3";
  mesh.origin = o9.at;
  mesh.angle = (o9.rotation || 0) * Math.PI / 180;
  const box = (x2, y3, z2, ww, hh, dd, cc = c6, r6 = 0, mat = 0) => mesh.box(x2, y3, z2, ww, hh, dd, cc, r6, mat);
  if (o9.type === "bed") {
    box(0, 0.24, 0, w2, 0.33, d3, "#30383d", 0.05);
    for (const x2 of [-w2 * 0.38, w2 * 0.38]) for (const z2 of [-d3 * 0.38, d3 * 0.38]) mesh.cylinder(x2, 0.1, z2, 0.035, 0.18, "#afb4b3");
    if (o9.headboard !== false) box(0, 0.86, -d3 / 2 + 0.02, w2 + 0.06, 1.05, 0.13, "#30383d", 0.04);
    box(0, 0.48, 0, w2 * 0.98, 0.22, d3 * 0.96, "#e5e2d9", 0.08);
    box(0, 0.64, 0.23, w2 * 0.99, 0.23, d3 * 0.72, o9.color || "#eeeade", 0.11, 3);
    box(-w2 * 0.25, 0.72, -d3 * 0.31, w2 * 0.45, 0.19, 0.52, "#faf7ed", 0.08, 3);
    box(w2 * 0.25, 0.72, -d3 * 0.31, w2 * 0.45, 0.19, 0.52, "#e7e4db", 0.08, 3);
    box(0, 0.78, -d3 * 0.13, 0.52, 0.2, 0.36, "#c5cccb", 0.09, 3);
    box(0, 0.77, 0.67, w2 * 0.98, 0.07, 0.31, "#c6c1b5", 0.03);
    box(0, 0.42, d3 / 2 - 0.02, w2 * 0.9, 0.014, 0.025, glow, 5e-3, on ? 1 : 0);
  } else if (o9.type === "sofa") {
    box(0, 0.23, 0, w2, 0.28, d3, c6, 0.06);
    box(0, 0.46, 0.04, w2 * 0.88, 0.22, d3 * 0.85, c6, 0.08);
    box(0, 0.73, -d3 * 0.4, w2, 0.64, 0.17, c6, 0.08);
    for (const x2 of [-w2 * 0.46, w2 * 0.46]) box(x2, 0.53, 0, 0.14, 0.48, d3, c6, 0.06);
    for (const x2 of [-w2 * 0.25, w2 * 0.25]) box(x2, 0.82, -d3 * 0.24, w2 * 0.4, 0.34, 0.19, o9.color || "#8e9693", 0.07);
    for (const x2 of [-w2 * 0.38, w2 * 0.38]) for (const z2 of [-d3 * 0.32, d3 * 0.32]) box(x2, 0.08, z2, 0.04, 0.16, 0.04, "#394346");
  } else if (o9.type === "desk") {
    box(0, 0.75, 0, w2, 0.05, d3, "#c4b298", 0.018);
    for (const x2 of o9.openRight ? [-w2 / 2 + 0.18] : [-w2 / 2 + 0.18, w2 / 2 - 0.18]) {
      box(x2, 0.36, 0, 0.36, 0.7, d3 * 0.88, "#eeeae1", 0.012);
      for (const y3 of [0.2, 0.4, 0.6]) box(x2, y3, -d3 * 0.451, 0.22, 0.018, 0.012, "#b8b6ae");
    }
    if (o9.openRight) {
      for (const z2 of [-d3 * 0.36, d3 * 0.36]) box(w2 / 2 - 0.05, 0.37, z2, 0.045, 0.71, 0.045, "#eeece3");
      box(w2 / 2 - 0.05, 0.05, 0, 0.045, 0.045, d3 * 0.78, "#eeece3");
    }
    if (o9.screen !== false) {
      box(-0.15, 1.13, -d3 * 0.26, 0.87, 0.47, 0.043, "#222c32", 0.018);
      mesh.panel(-0.15, 1.13, -d3 * 0.26 + 0.029, 0.79, 0.39, on ? "#538f91" : "#182329", on ? 5 : 0);
      if (on) mesh.panel(-0.15, 1.13, -d3 * 0.26 - 0.029, 0.79, 0.39, "#538f91", 5, true);
      box(-0.15, 0.86, -d3 * 0.24, 0.055, 0.18, 0.035, "#484e52");
      box(-0.15, 0.796, -d3 * 0.2, 0.35, 0.025, 0.19, "#42484a", 0.012);
    }
    box(-0.15, 0.79, d3 * 0.11, 0.56, 0.024, 0.2, "#333b41", 0.01);
    box(0.35, 0.79, d3 * 0.13, 0.075, 0.025, 0.11, "#686c6b", 0.024);
  } else if (o9.type === "monitor") {
    box(0, 0, 0, w2, h5, d3, "#222c32", 0.018);
    mesh.panel(0, 0, d3 / 2 + 9e-3, w2 - 0.035, h5 - 0.035, on ? "#538f91" : "#182329", on ? 5 : 0);
    if (on) mesh.panel(0, 0, -d3 / 2 - 9e-3, w2 - 0.035, h5 - 0.035, "#538f91", 5, true);
    box(0, -h5 / 2 - 0.09, -0.01, 0.04, 0.18, 0.035, "#4c5357");
    box(0, -h5 / 2 - 0.19, 0.015, w2 * 0.45, 0.025, 0.2, "#434b50", 0.012);
  } else if (o9.type === "pc") {
    box(0, h5 / 2, 0, w2, h5, d3, "#25323a", 0.025);
    box(w2 / 2 + 2e-3, h5 * 0.52, 0, 7e-3, h5 * 0.8, d3 * 0.84, "#334952");
    box(w2 * 0.2, h5 * 0.53, d3 / 2 + 0.012, 0.018, h5 * 0.81, 0.013, on ? glow : "#43535a", 6e-3, on ? 1 : 0);
    for (const y3 of [h5 * 0.28, h5 * 0.64]) mesh.cylinder(0, y3, 0, 0.09, 0.035, "#73939a");
  } else if (o9.type === "console") {
    if (o9.variant === "switch") {
      box(0, h5 * 0.65, 0, w2 * 0.72, h5 * 0.7, d3 * 0.4, "#202a30", 0.018);
      box(-w2 * 0.43, h5 * 0.65, 0, w2 * 0.14, h5 * 0.7, d3 * 0.5, o9.joycon_colors?.[0] || "#f3f3ef", 0.02);
      box(w2 * 0.43, h5 * 0.65, 0, w2 * 0.14, h5 * 0.7, d3 * 0.5, o9.joycon_colors?.[1] || "#f3f3ef", 0.02);
      box(0, h5 * 0.28, d3 * 0.2, w2 * 0.76, h5 * 0.56, d3 * 0.65, "#eeefeb", 0.012);
      for (const x2 of [-w2 * 0.43, w2 * 0.43]) mesh.cylinder(x2, h5 * 0.75, d3 * 0.3, w2 * 0.027, d3 * 0.08, "#313b40", 12);
      box(w2 * 0.29, h5 * 0.1, d3 * 0.54, w2 * 0.035, h5 * 0.035, 5e-3, on ? "#75c9a5" : "#9ba9a3", 0, on ? 1 : 0);
    } else {
      box(0, h5 * 0.5, 0, w2 * 0.6, h5 * 0.94, d3 * 0.88, "#202a30", 0.018);
      box(-w2 * 0.4, h5 * 0.51, 0, w2 * 0.18, h5, d3, "#f2f2ec", 0.018);
      box(w2 * 0.4, h5 * 0.51, 0, w2 * 0.18, h5, d3, "#eeefed", 0.018);
      box(0, 8e-3, 0, w2 * 1.15, 0.016, d3 * 0.8, "#283237", 8e-3);
      for (const x2 of [-w2 * 0.27, w2 * 0.27]) box(x2, h5 * 0.53, d3 * 0.45, w2 * 0.035, h5 * 0.82, 6e-3, on ? "#63a8ed" : "#485f70", 2e-3, on ? 1 : 0);
      box(w2 * 0.35, h5 * 0.25, d3 * 0.5, 5e-3, h5 * 0.29, 8e-3, "#535c63");
    }
  } else if (o9.type === "chair") {
    box(0, 0.48, 0, w2, 0.09, d3 * 0.8, c6, 0.065);
    box(0, 0.85, -d3 * 0.32, w2 * 0.86, 0.6, 0.065, c6, 0.04);
    for (let j2 = 0; j2 < 9; j2++) box(0, 0.6 + j2 * 0.057, -d3 * 0.32 + 0.037, w2 * 0.74, 8e-3, 8e-3, "#a2acaa");
    box(0, 1.21, -d3 * 0.35, w2 * 0.64, 0.16, 0.1, c6, 0.04);
    mesh.cylinder(0, 0.25, 0, 0.035, 0.4, "#aeb3b2");
    for (let j2 = 0; j2 < 5; j2++) {
      const a3 = j2 * Math.PI * 2 / 5;
      const save = mesh.angle;
      mesh.angle += a3;
      box(0, 0.1, 0.15, 0.045, 0.035, 0.3, "#aeb3b2", 0.01);
      mesh.cylinder(0, 0.055, 0.3, 0.032, 0.06, "#485459", 12);
      mesh.angle = save;
    }
    for (const x2 of [-0.24, 0.24]) box(x2, 0.69, 0, 0.04, 0.04, 0.29, "#838d90", 0.01);
  } else if (o9.type === "led-strip") {
    box(0, 0, 0, w2, Math.min(h5, 0.025), Math.min(d3, 0.025), on ? glow : "#d6dbd5", 4e-3, on ? 1 : 0);
  } else if (o9.type === "shelf") {
    const cols = clamp2(Math.round(o9.columns || 3), 1, 6), rows = clamp2(Math.round(o9.rows || 4), 1, 6), t6 = 0.035;
    if (o9.backed) box(0, h5 / 2, -d3 / 2 + 0.012, w2, h5, 0.024, c6);
    else for (const col of o9.backed_columns || []) box(-w2 / 2 + (col + 0.5) * w2 / cols, h5 / 2, -d3 / 2 + 0.012, w2 / cols, h5, 0.024, c6);
    for (let i7 = 0; i7 <= cols; i7++) box(-w2 / 2 + i7 * w2 / cols, h5 / 2, 0, t6, h5, d3, c6);
    for (let j2 = 0; j2 <= rows; j2++) box(0, j2 * h5 / rows, 0, w2, t6, d3, c6);
    for (let i7 = 0; i7 < cols; i7++) for (let j2 = 0; j2 < rows; j2++) {
      if (o9.empty_cells?.some((p4) => p4[0] === i7 && p4[1] === j2)) continue;
      const x2 = -w2 / 2 + (i7 + 0.5) * w2 / cols, y3 = j2 * h5 / rows + 0.035;
      for (let k2 = 0; k2 < 3; k2++) box(x2 + (k2 - 1) * w2 / cols * 0.17, y3 + h5 / rows * 0.3, 0, w2 / cols * 0.13, h5 / rows * 0.58, d3 * 0.64, (o9.design === "manga" ? ["#e4dfd2", "#333a3d", "#b8bab3"] : ["#788f91", "#aa785d", "#c3b89c"])[(i7 + j2 + k2) % 3]);
    }
  } else if (o9.type === "tower-fan") {
    mesh.cylinder(0, 0.07, 0, w2 * 0.44, 0.14, c6);
    box(0, h5 * 0.27, 0, w2 * 0.55, h5 * 0.42, d3 * 0.58, c6, 0.06);
    const r6 = w2 * 0.36, cy = h5 * 0.69, hh = h5 * 0.5;
    for (const x2 of [-r6, r6]) box(x2, cy, 0, w2 * 0.14, hh, d3 * 0.45, c6, 0.05);
    for (const y3 of [cy - hh / 2, cy + hh / 2]) box(0, y3, 0, w2 * 0.8, w2 * 0.14, d3 * 0.45, c6, 0.05);
    box(0, h5 * 0.21, d3 * 0.31, w2 * 0.18, 0.025, 0.012, on ? "#73c6dd" : "#8a969b", 6e-3, on ? 1 : 0);
  } else if (o9.type === "wardrobe-inset") {
    box(0, h5 / 2, -0.035, w2, h5, 0.045, c6);
    for (const x2 of [-w2 / 2 - 0.045, w2 / 2 + 0.045]) box(x2, h5 / 2, 0.015, 0.09, h5 + 0.12, 0.11, "#ece9e1");
    box(0, h5 + 0.045, 0.015, w2 + 0.18, 0.09, 0.11, "#ece9e1");
    box(0, h5 / 2, 5e-3, 0.018, h5, 0.016, "#6c7477");
    for (const x2 of [-0.055, 0.055]) box(x2, h5 * 0.4, 0.025, 0.012, 0.1, 0.028, "#8f999b", 4e-3);
  } else if (o9.type === "dresser" || o9.type === "wardrobe") {
    box(0, h5 / 2, 0, w2, h5, d3, c6, 0.018);
    const leaves = o9.leaves || 2;
    for (let i7 = 1; i7 < leaves; i7++) box(-w2 / 2 + w2 * i7 / leaves, h5 / 2, d3 / 2 + 3e-3, 0.012, h5 * 0.96, 8e-3, "#8e9595");
    for (let i7 = 0; i7 < leaves; i7++) box(-w2 / 2 + w2 * (i7 + 0.5) / leaves, h5 * 0.63, d3 / 2 + 0.016, 0.015, 0.15, 0.02, o9.type === "dresser" ? "#7b2c31" : "#90989a", 5e-3);
  } else if (o9.type === "tv") {
    box(0, 0, 0, w2, h5, d3, "#20292f", 0.035);
    mesh.panel(0, 0, d3 / 2 + 0.012, w2 - 0.045, h5 - 0.045, on ? "#40647b" : "#182329", on ? 4 : 0);
    if (on) mesh.panel(0, 0, -d3 / 2 - 0.012, w2 - 0.045, h5 - 0.045, "#40647b", 4, true);
    box(0, -h5 / 2 + 0.012, d3 / 2 + 0.018, 0.06, 8e-3, 0.01, "#bac2c2");
  } else if (o9.type === "window") {
    box(-w2 / 2, 0, 0, 0.065, h5, 0.16, "#f9f7ee");
    box(w2 / 2, 0, 0, 0.065, h5, 0.16, "#f9f7ee");
    box(0, h5 / 2, 0, w2, 0.065, 0.16, "#f9f7ee");
    box(0, -h5 / 2, 0, w2 + 0.15, 0.07, 0.31, "#f9f7ee");
    box(0, 0, 0, 0.045, h5, 0.12, "#f9f7ee");
    for (const x2 of [-w2 * 0.36, w2 * 0.36]) box(x2, 0, -0.025, 0.02, h5 - 0.12, 0.012, "#bad6d4");
    mesh.panel(0, 0, 0.055, w2 - 0.08, h5 - 0.09, "#adcace", 6);
    const frameId = mesh.objectId;
    if (!mesh.editMode) mesh.objectId = scene.hotspots.findIndex((h6) => h6.key === o9.cover) + 1;
    box(0, h5 / 2 + 0.055, 0.04, w2 + 0.13, 0.11, 0.18, "#eae9e0", 0.016);
    const pos = signals[o9.cover]?.attributes?.current_position, closed = typeof pos === "number" ? (100 - clamp2(pos, 0, 100)) / 100 : 0;
    if (closed > 0) {
      box(0, h5 / 2 - h5 * closed / 2, 0.072, w2 - 0.09, h5 * closed, 0.025, "#b0b4ae");
      for (let j2 = 0; j2 < Math.floor(h5 * closed / 0.065); j2++) box(0, h5 / 2 - j2 * 0.065, 0.089, w2 - 0.1, 8e-3, 8e-3, "#909995");
    }
    mesh.objectId = frameId;
  } else if (o9.type === "door") {
    box(-w2 / 2, 0, 0, 0.055, h5, 0.14, "#f7f4ed");
    box(w2 / 2, 0, 0, 0.055, h5, 0.14, "#f7f4ed");
    box(0, h5 / 2, 0, w2, 0.055, 0.14, "#f7f4ed");
    box(0, 0, 0, w2 - 0.06, h5 - 0.025, 0.035, "#e7e5dd", 8e-3);
    box(w2 * 0.32, -0.05, 0.04, 0.11, 0.018, 0.028, "#939e9f", 8e-3);
  } else if (o9.type === "radiator") {
    box(0, 0, 0, w2, h5, d3, "#f6f2e8", 0.025);
    for (let i7 = 0; i7 < 12; i7++) box(-w2 * 0.44 + i7 * w2 * 0.08, 0, d3 / 2 + 5e-3, 0.012, h5 * 0.84, 0.012, "#d2d1c8");
  } else if (o9.type === "lines") {
    const mat = on ? 1 : 0, lineColor = on ? glow : o9.bind ? "#f2f1eb" : c6;
    if (o9.segments) {
      for (const [a3, b3] of o9.segments) mesh.beam(a3, b3, 0.025, 0.025, lineColor, mat);
    } else {
      box(0, 0, 0.02, 0.045, h5, 0.035, glow, 0.015, mat);
      for (const sign of [-1, 1]) {
        const start = [0, 0, 0.022], end = [sign * h5 * 0.4, h5 * 0.28, 0.022], dx = end[0], dy = end[1], len = Math.hypot(dx, dy), nx = -dy / len * 0.02, ny = dx / len * 0.02;
        mesh.face([nx, ny, 0.04], [dx + nx, dy + ny, 0.04], [dx - nx, dy - ny, 0.04], [-nx, -ny, 0.04], glow, mat);
      }
    }
  } else if (o9.type === "blocks") {
    if (o9.panels) {
      for (const [x2, y3, pw, ph] of o9.panels) box(x2, y3, 0.025, pw, ph, 0.045, on ? glow : "#eeede7", 0.015, on ? 1 : 0);
    } else for (let i7 = 0; i7 < 4; i7++) box((i7 % 2 - 0.5) * w2 * 0.48, (Math.floor(i7 / 2) - 0.5) * h5 * 0.48, 0.03, w2 * 0.45, h5 * 0.45, 0.05, glow, 0.018, on ? 1 : 0);
  } else if (o9.type === "ring") {
    mesh.ring(0, 0, 0, w2 / 2, 0.025, on ? glow : "#dedacb", on ? 1 : 0);
    mesh.cylinder(0, 0.23, 0, 9e-3, 0.46, "#626b6a");
  } else if (o9.type === "collection") {
    for (let level = 0; level < 2; level++) for (let i7 = 0; i7 < 8; i7++) {
      const x2 = -w2 / 2 + 0.1 + i7 * (w2 - 0.2) / 7, y3 = level * 0.24;
      box(x2, y3 + 0.115, 0, 0.17, 0.23, 0.16, "#d8d5c8", 8e-3);
      box(x2, y3 + 0.13, d3 / 2 + 2e-3, 0.135, 0.15, 0.012, "#53606a");
      box(x2, y3 + 0.125, d3 / 2 + 0.013, 0.07, 0.07, 0.016, ["#a6b6ad", "#cba48d", "#af9d77"][i7 % 3], 0.018);
      box(x2, y3 + 0.2, d3 / 2 + 0.014, 0.1, 0.025, 8e-3, "#e8e6db");
    }
  } else if (o9.type === "camera") {
    box(0, 0, 0, w2, h5, d3, "#283138", 0.045);
    box(0, 0, d3 / 2 + 5e-3, w2 * 0.42, h5 * 0.48, 0.012, "#101e29", 0.03);
    box(0, -h5 * 0.65, -0.02, 0.045, h5 * 0.4, 0.05, "#485357");
  } else if (o9.type === "lamp" && o9.lamp_style === "photography") {
    mesh.cylinder(0, h5 * 0.4, 0, 0.014, h5 * 0.77, "#30393c", 12);
    const save = mesh.angle;
    for (let i7 = 0; i7 < 3; i7++) {
      mesh.angle = save + i7 * Math.PI * 2 / 3;
      mesh.beam([0, 0.34], [w2 * 0.49, 0.025], 0.023, 0.023, "#30393c");
    }
    mesh.angle = save;
    box(0, h5 * 0.8, 0, w2, h5 * 0.34, d3 * 0.27, "#30383b", 0.022);
    mesh.panel(0, h5 * 0.8, d3 * 0.15, w2 * 0.91, h5 * 0.29, on ? glow : "#eeeee7", on ? 1 : 0);
    box(0, h5 * 0.57, 0, 0.05, 0.13, 0.07, "#3a4549");
  } else if (o9.type === "lamp" && o9.lamp_style === "clip") {
    box(0, 0, 0, 0.065, 0.065, 0.08, "#454e53", 8e-3);
    for (const y3 of [-0.04, 0.04]) box(0, y3, 0.035, 0.08, 0.018, 0.11, "#454e53", 6e-3);
    mesh.beam([0, 0.03], [w2 * 0.36, h5 * 0.7], 0.024, 0.025, "#637074");
    box(w2 * 0.36, h5 * 0.7, d3 * 0.25, w2 * 0.62, 0.07, d3 * 0.6, "#525d62", 0.025);
    box(w2 * 0.36, h5 * 0.68, d3 * 0.49, w2 * 0.54, 0.045, 0.012, on ? glow : "#e1e2da", 0.01, on ? 1 : 0);
  } else if (o9.type === "lamp") {
    mesh.cylinder(0, 0.02, 0, 0.11, 0.035, "#d7dcda");
    box(0, 0.23, 0, 0.025, 0.42, 0.025, c6, 0.01);
    box(0, 0.44, -0.05, 0.29, 0.045, 0.13, on ? glow : c6, 0.02, on ? 1 : 0);
  } else if (o9.type === "backlight") {
    for (const x2 of [-w2 / 2, w2 / 2]) box(x2, 0, 0.015, 0.035, h5, 0.03, glow, 0.01, on ? 1 : 0);
    for (const y3 of [-h5 / 2, h5 / 2]) box(0, y3, 0.015, w2, 0.035, 0.03, glow, 0.01, on ? 1 : 0);
  } else if (o9.type === "floor-heat") {
    for (let j2 = 0; j2 < 6; j2++) box(0, 0.03, -d3 / 2 + (j2 + 0.5) * d3 / 6, w2, 0.015, 0.018, glow, 8e-3, on ? 1 : 0);
  } else if (o9.type === "poster") {
    box(0, 0, 0, w2, h5, 0.018, "#bbb3a0");
    box(0, 0, 0.014, w2 * 0.96, h5 * 0.97, 0.012, o9.design === "manga" ? "#eae8df" : o9.design === "wanted" ? "#cdbd95" : c6);
    if (o9.design === "wanted") {
      const letters = ["10001100011010110101101011010101010", "01110100011000111111100011000110001", "10001110011010110011100011000110001", "11111001000010000100001000010000100", "11111100001000011110100001000011111", "11110100011000110001100011000111110"], u5 = w2 * 0.82 / 36;
      letters.forEach((bits, j2) => {
        for (let k2 = 0; k2 < 35; k2++) if (bits[k2] === "1") box(-w2 * 0.4 + (j2 * 6 + k2 % 5) * u5, h5 * 0.3 + (3 - Math.floor(k2 / 5)) * u5, 0.028, u5 * 0.85, u5 * 0.85, 4e-3, "#39382f");
      });
      box(0, -h5 * 0.02, 0.028, w2 * 0.75, h5 * 0.4, 3e-3, "#b0a687");
      box(0, -h5 * 0.06, 0.033, w2 * 0.29, h5 * 0.28, 4e-3, "#d4b890", 0.01);
      box(0, h5 * 0.07, 0.038, w2 * 0.42, h5 * 0.055, 4e-3, "#786645");
      box(0, h5 * 0.115, 0.036, w2 * 0.25, h5 * 0.065, 4e-3, "#a58e58");
      box(0, h5 * 0.073, 0.041, w2 * 0.26, h5 * 0.018, 3e-3, "#9d5043");
      for (const x2 of [-w2 * 0.065, w2 * 0.065]) box(x2, -h5 * 0.035, 0.04, w2 * 0.025, h5 * 0.025, 3e-3, "#363b36");
      box(0, -h5 * 0.12, 0.04, w2 * 0.15, h5 * 0.012, 3e-3, "#4c4940");
      for (let i7 = 0; i7 < 3; i7++) box(0, -h5 * (0.3 + i7 * 0.045), 0.028, w2 * (0.65 - i7 * 0.12), h5 * 0.012, 3e-3, "#615a48");
    } else if (o9.design === "manga") {
      for (let j2 = 0; j2 < 3; j2++) {
        const yy = h5 * (0.3 - j2 * 0.29);
        box(0, yy, 0.027, w2 * 0.83, h5 * 0.24, 3e-3, "#42474a");
        box(0, yy, 0.03, w2 * 0.78, h5 * 0.21, 3e-3, "#d7d7cd");
        box(-w2 * 0.14, yy - 0.015, 0.033, w2 * 0.15, h5 * 0.12, 3e-3, "#6c7370", 0.01);
        box(w2 * 0.18, yy + 0.025, 0.034, w2 * 0.24, h5 * 0.055, 3e-3, "#f4f0e4", 0.01);
      }
    } else {
      box(-w2 * 0.15, h5 * 0.1, 0.025, w2 * 0.3, h5 * 0.58, 6e-3, "#c4aa79");
      box(w2 * 0.18, -h5 * 0.1, 0.027, w2 * 0.25, h5 * 0.3, 6e-3, "#52676d");
    }
  } else if (o9.type === "slope") {
    mesh.face([-w2 / 2, 0, -d3 / 2], [w2 / 2, h5, -d3 / 2], [w2 / 2, h5, d3 / 2], [-w2 / 2, 0, d3 / 2], c6);
    mesh.face([-w2 / 2, 0, -d3 / 2], [-w2 / 2, -0.04, -d3 / 2], [w2 / 2, h5 - 0.04, -d3 / 2], [w2 / 2, h5, -d3 / 2], c6);
  } else box(0, 0, 0, w2, h5, d3, c6, o9.radius || 0, o9.material || 0);
}
var VERT = `#version 300 es
in vec3 aPosition;in vec3 aNormal;in vec3 aColor;in float aMaterial;in float aObject;in vec2 aUv;in vec2 aWall;uniform mat4 uVP;uniform mat4 uLight;out vec3 vNormal;out vec3 vColor;out vec3 vWorld;out vec4 vShadow;out float vMaterial;flat out float vObject;out vec2 vUv;flat out vec2 vWall;void main(){vWorld=aPosition;vNormal=aNormal;vColor=aColor;vMaterial=aMaterial;vObject=aObject;vUv=aUv;vWall=aWall;vShadow=uLight*vec4(aPosition,1.);gl_Position=uVP*vec4(aPosition,1.);}`;
var FRAG = `#version 300 es
precision highp float;in vec3 vNormal;in vec3 vColor;in vec3 vWorld;in vec4 vShadow;in float vMaterial;uniform sampler2D uShadow;uniform float uPick;uniform float uSelected;uniform float uTime;uniform vec3 uEye;flat in float vObject;in vec2 vUv;flat in vec2 vWall;uniform float uWallFade;uniform vec3 uAmbient;uniform float uDirect;uniform float uShadowTexel;uniform int uLampCount;uniform vec4 uLampPosition[8];uniform vec4 uLampColor[8];out vec4 outColor;
void main(){if(length(vWall)>.1&&uWallFade>.5&&dot(normalize(uEye.xz),normalize(vWall))<.22)discard;if(uPick>.5){outColor=vec4(vObject/255.,0.,0.,1.);return;}if(vMaterial>5.5&&vMaterial<6.5)discard;vec3 n=normalize(vNormal);vec3 light=normalize(vec3(-3.5,8.,4.5));float diffuse=max(dot(n,light),0.);vec3 q=vShadow.xyz/vShadow.w*.5+.5;float shade=0.;float bias=max(.0014*(1.-diffuse),.0005);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float depth=texture(uShadow,q.xy+vec2(x,y)*uShadowTexel).r;shade+=(q.z-bias>depth?1.:0.);};shade/=9.;if(q.z>1.||q.x<0.||q.x>1.||q.y<0.||q.y>1.)shade=0.;vec3 base=vColor;if(vMaterial>1.5&&vMaterial<2.5){float plank=floor(vWorld.x/.16);float joint=step(.97,fract(vWorld.x/.16));float grain=sin(vWorld.z*21.+sin(vWorld.x*38.)*2.)*.009;float stagger=step(.987,fract((vWorld.z+mod(plank,3.)*.62)/1.8));base*=.94+.06*fract(sin(plank*12.98)*43758.5)+grain-joint*.12-stagger*.13;}if(vMaterial>2.5){base*=.98+sin(vWorld.x*42.+vWorld.z*27.)*.012;}vec3 col=base*(uAmbient+vec3(uDirect*diffuse*(1.-shade*.65)));for(int i=0;i<8;i++){if(i>=uLampCount)break;vec3 delta=uLampPosition[i].xyz-vWorld;float dist2=dot(delta,delta);float radius=uLampPosition[i].w;float falloff=1./(1.+dist2/(radius*radius));float facing=max(dot(n,normalize(delta+vec3(0.,.001,0.))),0.);float pool=(.13+.87*facing)*falloff*falloff;col+=base*uLampColor[i].rgb*uLampColor[i].w*pool*.72;}col=col/(vec3(1.)+max(col-vec3(.8),vec3(0.))*.35);if(vMaterial>.5&&vMaterial<1.5)col=base*1.22;if(vMaterial>3.5&&vMaterial<4.5){vec2 uv=vUv;float t=uTime*.7;vec2 q=(uv-vec2(.5,.52))*vec2(1.,.8);float rays=pow(max(0.,sin(atan(q.y,q.x)*28.+length(q)*18.-t*4.)),15.);col=mix(vec3(.08,.13,.32),vec3(.23,.42,.66),uv.y)+rays*.36;vec2 face=(uv-vec2(.51+sin(t)*.025,.48))/vec2(.23,.48);float head=1.-smoothstep(.9,1.,length(face));col=mix(col,vec3(.87,.68,.51),head);float hair=step(.68,uv.y)*step(abs(uv.x-.51),.27)+step(.62+sin(uv.x*48.)*.04,uv.y)*step(abs(uv.x-.51),.22);col=mix(col,vec3(.09,.16,.22),min(1.,hair));for(int side=-1;side<=1;side+=2){vec2 e=(uv-vec2(.51+float(side)*.1,.53))/vec2(.08,.025);float eye=1.-smoothstep(.8,1.,length(e));col=mix(col,vec3(.95,.97,.9),eye);float pupil=1.-smoothstep(.013,.021,length(uv-vec2(.51+float(side)*.1+sin(t)*.008,.53)));col=mix(col,vec3(.02,.24,.31),pupil);}float flash=pow(max(0.,sin((uv.x+uv.y)*31.-t*3.)),24.);col+=vec3(.3,.29,.16)*flash*.25;}else if(vMaterial>4.5&&vMaterial<5.5){vec2 uv=vUv;float t=uTime*.9;col=mix(vec3(.018,.035,.10),vec3(.025,.13,.25),uv.y);vec2 stars=vec2(fract(uv.x+t*.08),uv.y);float star=step(.985,fract(sin(dot(floor(stars*vec2(30.,18.)),vec2(12.989,78.233)))*43758.5));col+=vec3(.5,.7,.8)*star*.65;float py=.5+sin(t*1.6)*.18;vec2 ship=(uv-vec2(.26,py))/vec2(.09,.055);float body=step(abs(ship.y),1.-abs(ship.x)*.75)*step(abs(ship.x),1.);col=mix(col,vec3(.18,.85,.94),body);float flame=step(abs(uv.y-py),.015+sin(t*23.)*.004)*step(.12,uv.x)*step(uv.x,.18);col=mix(col,vec3(1.,.48,.15),flame);for(int j=0;j<3;j++){float x=1.-fract(t*.15+float(j)*.33),y=.28+float(j)*.22+sin(t+float(j))* .055;float enemy=step(abs(uv.x-x),.035)*step(abs(uv.y-y),.027);col=mix(col,vec3(.94,.24,.42),enemy);}float bolt=step(abs(uv.y-py),.006)*step(.33,uv.x)*step(fract((uv.x-t*.8)*4.),.22);col+=vec3(.22,.82,.9)*bolt;float hud=step(.92,uv.y)*step(.04,uv.x)*step(uv.x,.34);col=mix(col,vec3(.18,.83,.65),hud);col=mix(col,vec3(.32,.48,.7),step(uv.y,.035));}if(uSelected>.5&&abs(vObject-uSelected)<.1){float rim=pow(1.-abs(dot(n,normalize(uEye-vWorld))),2.);col=mix(col,vec3(.18,.59,.92),.3)+vec3(.09,.23,.35)*rim;}col=mix(col,vec3(.91,.9,.86),.025);outColor=vec4(col,1.);}`;
var SHADOW_V = `#version 300 es
in vec3 aPosition;in float aMaterial;uniform mat4 uVP;in vec2 aWall;out vec2 vShadowWall;out float vSkip;void main(){vShadowWall=aWall;vSkip=aMaterial;gl_Position=uVP*vec4(aPosition,1.);}`;
var SHADOW_F = `#version 300 es
precision highp float;in float vSkip;in vec2 vShadowWall;uniform float uWallFade;uniform vec3 uEye;void main(){if(uWallFade>.5&&length(vShadowWall)>.1&&dot(normalize(uEye.xz),normalize(vShadowWall))<.22)discard;if(vSkip>5.5&&vSkip<6.5)discard;}`;
var HomePlanRoomScene = class extends i4 {
  static properties = { scene: {}, signals: {}, environment: {}, mode: {}, activeKey: {}, editMode: { type: Boolean }, editMarkers: { type: Boolean }, showMarkers: { type: Boolean }, selectedObject: {}, wallMode: {}, _failed: { state: true }, _positions: { state: true } };
  static styles = i`:host{display:block;min-width:0;color:var(--hp-ink,#27313a)}.stage{position:relative;width:100%;box-sizing:border-box;aspect-ratio:1.15;min-height:280px;max-height:600px;overflow:hidden;border-radius:20px;background:radial-gradient(ellipse at 50% 40%,#f4f1e8,#dedfdc);touch-action:pan-y}.stage.is-3d{touch-action:none}.stage canvas,.top{display:block;width:100%;height:100%;position:absolute;inset:0}.tools{position:absolute;left:12px;bottom:12px;display:flex;gap:4px;padding:4px;border-radius:13px;background:#fffffff0;color:#29353e;box-shadow:0 3px 16px #17253316}.tools button{min-width:38px;height:38px;border:0;border-radius:9px;background:transparent;color:inherit;font:600 15px system-ui;cursor:pointer}.tools button[aria-pressed=true]{background:#dcebf7;color:#275f91}.tools button[data-walls]{font-size:10px}.tools button:hover{background:#e6eaec}.hint{position:absolute;right:14px;bottom:64px;max-width:48%;text-align:right;color:var(--scene-caption,#627078);font:10px system-ui;pointer-events:none}.hotspot{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;width:32px;height:32px;border:1px solid #ffffffc9;border-radius:12px;background:#fffffff0;color:#536370;box-shadow:0 3px 12px #25323c25;cursor:pointer;z-index:2}.hotspot.editing{touch-action:none;cursor:grab}.hotspot.editing:active{cursor:grabbing}.hotspot.editing.selected{z-index:5}.hotspot:after{content:"";position:absolute;inset:-6px}.hotspot.on{background:#fff0b8;color:#8e6200}.hotspot.selected{outline:3px solid #548add80;background:#e9f1ff;color:#2365bb}.hotspot.unavailable{color:#92999c;border-style:dashed}.hotspot ha-icon{--mdc-icon-size:18px;width:18px;height:18px;display:block}.hotspot span{position:absolute;top:41px;left:50%;transform:translateX(-50%);padding:4px 7px;background:#fffffff0;border-radius:6px;white-space:nowrap;font:600 10px system-ui;opacity:0;pointer-events:none}.hotspot:focus-visible span,.hotspot:hover span,.hotspot.selected span{opacity:1}
 .stage.is-2d{container-type:inline-size}
 .is-2d .hotspot:is(:focus-visible,:hover,.selected){z-index:3}
 .is-2d .hotspot span{box-sizing:border-box;width:max-content;max-width:min(170px,52cqw);white-space:normal;overflow-wrap:anywhere}
 .is-2d .hotspot span.above{top:auto;bottom:40px}
 .is-2d .hotspot span.near-left{transform:none}
 .is-2d .hotspot span.near-right{transform:translateX(-100%)}
 button:focus-visible{outline:3px solid #3270cf}.scale{position:absolute;left:15px;top:14px;font:10px system-ui;letter-spacing:.04em;color:var(--scene-caption,#65747a)}.fallback{padding:12px;color:#6a7379;font:12px system-ui}.top{box-sizing:border-box;padding:62px 14px 22px}.stage.is-2d .tools{top:9px;right:9px;left:auto;bottom:auto}.stage.is-2d .hint{bottom:6px;left:14px;right:14px;max-width:none;text-align:center}.top .object{stroke:#ffffffaa;stroke-width:.015}.top text{font: .095px system-ui;fill:#586b76}.top .wall{fill:none;stroke:#8c989d;stroke-width:.07}.selected-label{position:absolute;right:12px;top:12px;padding:7px 11px;background:#e6f1ff;color:#245a90;border:1px solid #92b9ea;border-radius:10px;font:600 11px system-ui;max-width:50%}.top [role=button]{cursor:pointer;outline:none}.top .chosen .object{stroke:#347fc6;stroke-width:.05}.top .grid{stroke:#9ba6a419;stroke-width:.01}@media(max-width:460px){.stage{min-height:290px;aspect-ratio:1.06}.hint{font-size:9px;right:10px;bottom:62px;max-width:calc(100% - 20px)}.tools{left:8px;bottom:8px}.hotspot{width:32px;height:32px;border-radius:10px}.tools button{min-width:34px}}`;
  constructor() {
    super();
    this.mode = "3d";
    this.wallMode = "auto";
    this.signals = {};
    this.environment = {};
    this._positions = [];
    this.yaw = -0.57;
    this.pitch = 0.83;
    this.zoom = 1;
    this._zooms = {};
    this._epoch = 0;
    this._pointers = /* @__PURE__ */ new Map();
    this._visible = true;
    this._visibility = () => this._requestDraw();
    this._motion = () => this._requestDraw();
    this._resolutionChange = () => {
      this._watchResolution();
      this._requestDraw();
    };
  }
  connectedCallback() {
    super.connectedCallback();
    const epoch = ++this._epoch;
    this.updateComplete.then(() => {
      if (this.isConnected && epoch === this._epoch) {
        this._init();
        this._intersection = new IntersectionObserver((entries) => {
          this._visible = entries[0]?.isIntersecting !== false;
          this._requestDraw();
        });
        this._intersection.observe(this);
      }
    });
    this._watchResolution();
    document.addEventListener("visibilitychange", this._visibility);
    this._reduced = matchMedia("(prefers-reduced-motion: reduce)");
    this._reduced.addEventListener("change", this._motion);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._epoch++;
    this._dispose();
    this._pointers.clear();
    this._intersection?.disconnect();
    document.removeEventListener("visibilitychange", this._visibility);
    this._reduced?.removeEventListener("change", this._motion);
    this._resolution?.removeEventListener("change", this._resolutionChange);
    this._resolution = null;
  }
  updated(changed) {
    if (changed.has("scene")) {
      if (this.scene) {
        validateRoomScene(this.scene);
        const old = changed.get("scene");
        if (!this.editMode || !old || JSON.stringify(old.camera) !== JSON.stringify(this.scene.camera) || JSON.stringify(old.size) !== JSON.stringify(this.scene.size)) {
          this.yaw = this.scene.camera?.yaw ?? -0.57;
          this.pitch = this.scene.camera?.pitch ?? 0.83;
          this._zooms = {};
          this.zoom = this._initialZoom();
        }
      }
      this._signature = "";
    }
    if (changed.has("mode")) {
      if (changed.get("mode") && !changed.has("scene")) this._zooms[changed.get("mode")] = this.zoom;
      this.zoom = this._zooms[this.mode] ?? this._initialZoom();
      this._dispose();
    }
    if (changed.has("_failed") && this._failed) this.zoom = 1;
    if (this.mode === "3d") this._init();
    this._requestDraw();
  }
  _watchResolution() {
    this._resolution?.removeEventListener("change", this._resolutionChange);
    this._resolution = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    this._resolution.addEventListener("change", this._resolutionChange);
  }
  _program(vs, fs) {
    const gl = this._gl;
    const shader = (type, text3) => {
      const s6 = gl.createShader(type);
      gl.shaderSource(s6, text3);
      gl.compileShader(s6);
      if (!gl.getShaderParameter(s6, gl.COMPILE_STATUS)) {
        const error = gl.getShaderInfoLog(s6);
        gl.deleteShader(s6);
        throw Error(error);
      }
      return s6;
    };
    const v3 = shader(gl.VERTEX_SHADER, vs), f4 = shader(gl.FRAGMENT_SHADER, fs), p4 = gl.createProgram();
    gl.attachShader(p4, v3);
    gl.attachShader(p4, f4);
    gl.linkProgram(p4);
    gl.deleteShader(v3);
    gl.deleteShader(f4);
    if (!gl.getProgramParameter(p4, gl.LINK_STATUS)) throw Error("Initialisation graphique impossible");
    return p4;
  }
  _init() {
    if (this._gl || this._failed || !this.isConnected || this.mode !== "3d" || !this.scene) return;
    let canvas = this.renderRoot.querySelector("canvas");
    if (!canvas) return;
    if (this._lostCanvas) {
      const fresh = document.createElement("canvas");
      fresh.setAttribute("aria-label", "Vue tridimensionnelle de la pièce");
      canvas.replaceWith(fresh);
      canvas = fresh;
      this._lostCanvas = false;
    }
    try {
      const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: "low-power" });
      if (!gl) throw Error("WebGL indisponible");
      this._gl = gl;
      this._canvas = canvas;
      this._contextLost = () => {
        this._dispose();
        this._failed = true;
      };
      canvas.addEventListener("webglcontextlost", this._contextLost);
      this._main = this._program(VERT, FRAG);
      this._shadowProgram = this._program(SHADOW_V, SHADOW_F);
      this._buffer = gl.createBuffer();
      this._renderLimit = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
      this._shadowSize = roomRenderSize(1, 1, window.devicePixelRatio || 1, matchMedia("(pointer:fine)").matches, this._renderLimit).shadowSize;
      this._depth = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this._depth);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, this._shadowSize, this._shadowSize, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this._fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this._fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this._depth, 0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error("Ombres indisponibles");
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this._resize = new ResizeObserver(() => this._requestDraw());
      this._resize.observe(canvas);
      this._signature = "";
      this._requestDraw();
    } catch {
      this._dispose();
      this._failed = true;
    }
  }
  _dispose() {
    clearTimeout(this._animationTimer);
    this._animationTimer = 0;
    cancelAnimationFrame(this._frame);
    this._frame = 0;
    this._resize?.disconnect();
    this._resize = null;
    this._canvas?.removeEventListener("webglcontextlost", this._contextLost);
    this._objectDrag = null;
    this._markerDrag = null;
    const g2 = this._gl;
    if (g2) {
      for (const p4 of [this._main, this._shadowProgram]) if (p4) g2.deleteProgram(p4);
      if (this._buffer) g2.deleteBuffer(this._buffer);
      if (this._depth) g2.deleteTexture(this._depth);
      if (this._fb) g2.deleteFramebuffer(this._fb);
      g2.getExtension("WEBGL_lose_context")?.loseContext();
      this._lostCanvas = true;
    }
    this._gl = null;
    this._main = null;
    this._shadowProgram = null;
    this._buffer = null;
    this._depth = null;
    this._fb = null;
    this._signature = "";
  }
  _requestDraw() {
    if (!this.isConnected || this._frame) return;
    this._frame = requestAnimationFrame(() => {
      this._frame = 0;
      if (this.isConnected) this._draw();
    });
  }
  _geometry() {
    const mesh = new Mesh(), [w2, d3] = this.scene.size;
    mesh.editMode = this.editMode;
    if (this.scene.outline) {
      const points = this.scene.outline;
      for (const t6 of triangulate(points)) {
        for (const i7 of t6) mesh.vertex([points[i7][0], 0.025, points[i7][1]], [0, 1, 0], "#a7aaa5", 2);
        for (const i7 of t6) mesh.vertex([points[i7][0], -0.1, points[i7][1]], [0, -1, 0], "#eceae3");
      }
      for (let i7 = 0; i7 < points.length; i7++) {
        const a3 = points[i7], b3 = points[(i7 + 1) % points.length];
        mesh.face([a3[0], -0.1, a3[1]], [b3[0], -0.1, b3[1]], [b3[0], 0.025, b3[1]], [a3[0], 0.025, a3[1]], "#eae8e0");
      }
    } else {
      mesh.box(0, -0.1, 0, w2 + 0.16, 0.2, d3 + 0.16, "#f0eee8", 0.025);
      mesh.box(0, 8e-3, 0, w2, 0.035, d3, "#a7aaa5", 0, 2);
    }
    this._keys = this.scene.hotspots.map((h5) => h5.key);
    for (const [i7, o9] of this.scene.objects.entries()) {
      mesh.wall = o9.type === "window" ? [0, 0] : o9.wallNormal || [0, 0];
      mesh.objectId = this.editMode ? i7 + 1 : this._keys.indexOf(o9.select || o9.bind) + 1;
      furnish(mesh, o9, this.signals || {}, this.scene);
    }
    return new Float32Array(mesh.vertices);
  }
  _attributes(program) {
    const gl = this._gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this._buffer);
    for (const [name, size, offset] of [["aPosition", 3, 0], ["aNormal", 3, 12], ["aColor", 3, 24], ["aMaterial", 1, 36], ["aObject", 1, 40], ["aUv", 2, 44], ["aWall", 2, 52]]) {
      const loc = gl.getAttribLocation(program, name);
      if (loc < 0) continue;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 60, offset);
    }
  }
  _draw() {
    if (!this.scene) return;
    if (this.mode === "2d" || this._failed) {
      const top = this.renderRoot.querySelector("svg.top"), matrix = top?.getScreenCTM(), rect = this.renderRoot.querySelector(".stage")?.getBoundingClientRect();
      if (!matrix || !rect) return;
      const positions2 = this.scene.hotspots.map((h5) => {
        const anchor = roomPlanAnchor(this.scene, h5), p4 = new DOMPoint(...anchor).matrixTransform(matrix);
        return { ...h5, x: (p4.x - rect.left) / rect.width * 100, y: (p4.y - rect.top) / rect.height * 100 };
      });
      if (JSON.stringify(positions2) !== JSON.stringify(this._positions)) this._positions = positions2;
      return;
    }
    const gl = this._gl;
    if (!gl) return;
    const canvas = this._canvas, box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const quality = roomRenderSize(box.width, box.height, window.devicePixelRatio || 1, matchMedia("(pointer:fine)").matches, this._renderLimit);
    this._quality = quality;
    const cw = quality.width, ch = quality.height;
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const signature2 = JSON.stringify([this.scene, this.signals, this.editMode]);
    if (signature2 !== this._signature) {
      const vertices = this._geometry();
      gl.bindBuffer(gl.ARRAY_BUFFER, this._buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      this._count = vertices.length / 15;
      this._signature = signature2;
      this._shadowDirty = true;
    }
    const span = Math.max(...this.scene.size) * 1.48 / this._cameraZoom(box), eye = [Math.sin(this.yaw) * 12 * Math.cos(this.pitch), 12 * Math.sin(this.pitch), Math.cos(this.yaw) * 12 * Math.cos(this.pitch)], vp = multiply(ortho(span * box.width / box.height, span), lookAt(eye, [0, 0.65, 0])), lp = multiply(ortho(11, 11), lookAt([-3.5, 8, 4.5], [0, 0, 0]));
    const fade = this.wallMode === "solid" ? 0 : 1;
    if (this._shadowYaw !== this.yaw || this._shadowFade !== fade) this._shadowDirty = true;
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    if (this._shadowDirty) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this._fb);
      gl.viewport(0, 0, this._shadowSize, this._shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this._shadowProgram);
      this._attributes(this._shadowProgram);
      gl.uniformMatrix4fv(gl.getUniformLocation(this._shadowProgram, "uVP"), false, lp);
      gl.uniform1f(gl.getUniformLocation(this._shadowProgram, "uWallFade"), fade);
      gl.uniform3fv(gl.getUniformLocation(this._shadowProgram, "uEye"), eye);
      gl.drawArrays(gl.TRIANGLES, 0, this._count);
      this._shadowDirty = false;
      this._shadowYaw = this.yaw;
      this._shadowFade = fade;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this._main);
    this._attributes(this._main);
    gl.uniformMatrix4fv(gl.getUniformLocation(this._main, "uVP"), false, vp);
    gl.uniformMatrix4fv(gl.getUniformLocation(this._main, "uLight"), false, lp);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this._depth);
    gl.uniform1i(gl.getUniformLocation(this._main, "uShadow"), 0);
    gl.uniform1f(gl.getUniformLocation(this._main, "uShadowTexel"), 1 / this._shadowSize);
    const lighting = roomLighting(this.scene, this.signals, this.environment);
    this._lighting = lighting;
    gl.uniform3fv(gl.getUniformLocation(this._main, "uAmbient"), lighting.ambient);
    gl.uniform1f(gl.getUniformLocation(this._main, "uDirect"), lighting.direct);
    gl.uniform1i(gl.getUniformLocation(this._main, "uLampCount"), lighting.sources.length);
    const lampPositions = new Float32Array(32), lampColors = new Float32Array(32);
    lighting.sources.forEach((s6, i7) => {
      lampPositions.set([...s6.at, s6.radius], i7 * 4);
      lampColors.set([...s6.rgb, s6.intensity], i7 * 4);
    });
    gl.uniform4fv(gl.getUniformLocation(this._main, "uLampPosition[0]"), lampPositions);
    gl.uniform4fv(gl.getUniformLocation(this._main, "uLampColor[0]"), lampColors);
    gl.uniform1f(gl.getUniformLocation(this._main, "uPick"), 0);
    gl.uniform1f(gl.getUniformLocation(this._main, "uSelected"), this.editMode ? Number.isInteger(this.selectedObject) ? this.selectedObject + 1 : 0 : this._keys.indexOf(this.activeKey) + 1);
    gl.uniform1f(gl.getUniformLocation(this._main, "uTime"), this._reduced?.matches ? 0 : performance.now() / 1e3);
    gl.uniform3fv(gl.getUniformLocation(this._main, "uEye"), eye);
    gl.uniform1f(gl.getUniformLocation(this._main, "uWallFade"), fade);
    gl.drawArrays(gl.TRIANGLES, 0, this._count);
    const positions = this.scene.hotspots.map((h5) => {
      const p4 = project(roomAnchor(this.scene, h5), vp);
      return { ...h5, x: (p4[0] + 1) * 50, y: (1 - p4[1]) * 50 };
    });
    if (JSON.stringify(positions) !== JSON.stringify(this._positions)) this._positions = positions;
    this._animate();
  }
  _animate() {
    clearTimeout(this._animationTimer);
    this._animationTimer = 0;
    if (!this.isConnected || this.mode !== "3d" || this._failed || this.editMode || !this._visible || document.visibilityState === "hidden" || this._reduced?.matches) return;
    if (this.scene.objects.some((o9) => (o9.type === "tv" || o9.type === "monitor" || o9.type === "desk" && o9.screen !== false) && sceneActive(this.scene, this.signals, o9.bind))) this._animationTimer = setTimeout(() => {
      this._animationTimer = 0;
      this._requestDraw();
    }, 100);
  }
  _pick(x2, y3) {
    const gl = this._gl, canvas = this._canvas;
    if (!gl || !this._main) return;
    const b3 = canvas.getBoundingClientRect();
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this._main);
    gl.uniform1f(gl.getUniformLocation(this._main, "uPick"), 1);
    gl.drawArrays(gl.TRIANGLES, 0, this._count);
    const pixel = new Uint8Array(4);
    gl.readPixels(clamp2(Math.floor((x2 - b3.left) / b3.width * canvas.width), 0, canvas.width - 1), clamp2(Math.floor((b3.bottom - y3) / b3.height * canvas.height), 0, canvas.height - 1), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    this._draw();
    const id = pixel[0];
    if (this.editMode) {
      if (id > 0 && id <= this.scene.objects.length) this.dispatchEvent(new CustomEvent("room-object-selected", { detail: { index: id - 1 }, bubbles: true, composed: true }));
    } else if (id > 0 && id <= this._keys.length) this._select(this._keys[id - 1]);
    return id;
  }
  _down(e6) {
    if (e6.button > 0 || e6.target.closest("button") || this.mode !== "3d") return;
    e6.currentTarget.setPointerCapture(e6.pointerId);
    this._tap = { x: e6.clientX, y: e6.clientY, moved: false };
    this._pointers.set(e6.pointerId, { x: e6.clientX, y: e6.clientY });
    if (this._pointers.size > 1) this._tap.moved = true;
    this._lastDistance = null;
  }
  _move(e6) {
    const old = this._pointers.get(e6.pointerId);
    if (!old) return;
    if (Math.hypot(e6.clientX - this._tap.x, e6.clientY - this._tap.y) > 5) this._tap.moved = true;
    this._pointers.set(e6.pointerId, { x: e6.clientX, y: e6.clientY });
    if (this._pointers.size === 2) {
      const [a3, b3] = [...this._pointers.values()], distance = Math.hypot(a3.x - b3.x, a3.y - b3.y);
      if (this._lastDistance) this.zoom = clamp2(this.zoom * distance / this._lastDistance, 0.7, 2.6);
      this._lastDistance = distance;
    } else {
      this.yaw += (e6.clientX - old.x) * 9e-3;
      this.pitch = clamp2(this.pitch + (e6.clientY - old.y) * 5e-3, 0.35, 1.35);
    }
    this._requestDraw();
  }
  _up(e6) {
    if (this._pointers.has(e6.pointerId) && this._pointers.size === 1 && !this._tap?.moved && e6.type !== "pointercancel") this._pick(e6.clientX, e6.clientY);
    this._pointers.delete(e6.pointerId);
    this._lastDistance = null;
    if (e6.currentTarget.hasPointerCapture(e6.pointerId)) e6.currentTarget.releasePointerCapture(e6.pointerId);
  }
  _cameraZoom(box) {
    const c6 = this.scene.camera;
    if (!c6?.fit) return this.zoom;
    const key = [box.width, box.height, c6.yaw, c6.pitch, c6.zoom].join(":");
    if (this._fitScene !== this.scene || this._fitKey !== key) {
      const [w2, d3] = this.scene.size, yaw = c6.yaw ?? -0.57, pitch = c6.pitch ?? 0.83, span = Math.max(w2, d3) * 1.48, eye = [Math.sin(yaw) * 12 * Math.cos(pitch), 12 * Math.sin(pitch), Math.cos(yaw) * 12 * Math.cos(pitch)], vp = multiply(ortho(span * box.width / box.height, span), lookAt(eye, [0, 0.65, 0]));
      const points = [...(this.scene.outline || [[-w2 / 2, -d3 / 2], [w2 / 2, -d3 / 2], [w2 / 2, d3 / 2], [-w2 / 2, d3 / 2]]).map(([x2, z2]) => [x2, 0, z2]), ...this.scene.hotspots.map((h5) => roomAnchor(this.scene, h5))].map((p4) => project(p4, vp)), extent = Math.max(...points.flatMap(([x2, y3]) => [Math.abs(x2) / 0.94, Math.abs(y3) / 0.92]));
      this._fitScale = extent > 0 ? Math.min(1, 1 / (extent * (c6.zoom ?? 1.12))) : 1;
      this._fitScene = this.scene;
      this._fitKey = key;
    }
    return this.zoom * this._fitScale;
  }
  _initialZoom() {
    return this.mode === "3d" && !this._failed ? this.scene?.camera?.zoom ?? 1.12 : 1;
  }
  _zoom(delta) {
    this.zoom = clamp2(this.zoom + delta, 0.7, 2.6);
    this.requestUpdate();
    this._requestDraw();
  }
  _select(key) {
    this.dispatchEvent(new CustomEvent("room-equipment-selected", { detail: { key }, bubbles: true, composed: true }));
  }
  _objectDown(e6, o9) {
    if (!this.editMode || this.editMarkers || e6.button > 0) return;
    e6.stopPropagation();
    e6.preventDefault();
    const svg = e6.currentTarget.ownerSVGElement;
    this._objectDrag = { index: this.scene.objects.indexOf(o9), o: o9, el: e6.currentTarget, matrix: svg.getScreenCTM().inverse(), start: new DOMPoint(e6.clientX, e6.clientY), point: [...o9.at] };
    e6.currentTarget.setPointerCapture(e6.pointerId);
    this.dispatchEvent(new CustomEvent("room-object-selected", { detail: { index: this._objectDrag.index }, bubbles: true, composed: true }));
  }
  _objectMove(e6) {
    const drag = this._objectDrag;
    if (!drag) return;
    const start = drag.start.matrixTransform(drag.matrix), end = new DOMPoint(e6.clientX, e6.clientY).matrixTransform(drag.matrix), x2 = clamp2(drag.o.at[0] + end.x - start.x, -this.scene.size[0] / 2, this.scene.size[0] / 2), z2 = clamp2(drag.o.at[2] + end.y - start.y, -this.scene.size[1] / 2, this.scene.size[1] / 2);
    drag.point = [Math.round(x2 * 100) / 100, drag.o.at[1], Math.round(z2 * 100) / 100];
    drag.el.setAttribute("transform", `translate(${x2} ${z2}) rotate(${-(drag.o.rotation || 0)})`);
  }
  _objectUp(e6, cancel = false) {
    const d3 = this._objectDrag;
    if (!d3) return;
    this._objectDrag = null;
    if (d3.el.hasPointerCapture(e6.pointerId)) d3.el.releasePointerCapture(e6.pointerId);
    d3.el.setAttribute("transform", `translate(${d3.o.at[0]} ${d3.o.at[2]}) rotate(${-(d3.o.rotation || 0)})`);
    if (!cancel) this.dispatchEvent(new CustomEvent("room-object-moved", { detail: { index: d3.index, at: d3.point }, bubbles: true, composed: true }));
  }
  _objectKey(e6, o9) {
    if (!this.editMode || this.editMarkers) return;
    const d3 = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e6.key];
    if (!d3) return;
    e6.preventDefault();
    this.dispatchEvent(new CustomEvent("room-object-moved", { detail: { index: this.scene.objects.indexOf(o9), at: [o9.at[0] + d3[0], o9.at[1], o9.at[2] + d3[1]] }, bubbles: true, composed: true }));
  }
  _markerSelected(key) {
    this.dispatchEvent(new CustomEvent("room-marker-selected", { detail: { key }, bubbles: true, composed: true }));
  }
  _markerDown(e6, h5) {
    if (!this.editMode || !this.editMarkers || this.mode !== "2d" || e6.button > 0 || this._markerDrag) return;
    e6.preventDefault();
    e6.stopPropagation();
    const svg = this.renderRoot.querySelector("svg.top"), matrix = svg?.getScreenCTM();
    if (!matrix) return;
    this._markerDrag = { pointerId: e6.pointerId, key: h5.key, el: e6.currentTarget, matrix: matrix.inverse(), screen: matrix, start: new DOMPoint(e6.clientX, e6.clientY), origin: roomPlanAnchor(this.scene, this.scene.hotspots.find((x2) => x2.key === h5.key) || h5), style: e6.currentTarget.style.cssText, moved: false };
    e6.currentTarget.setPointerCapture(e6.pointerId);
    this._markerSelected(h5.key);
  }
  _markerMove(e6) {
    const d3 = this._markerDrag;
    if (!d3 || d3.pointerId !== e6.pointerId) return;
    e6.stopPropagation();
    if (Math.hypot(e6.clientX - d3.start.x, e6.clientY - d3.start.y) < 3 && !d3.moved) return;
    d3.moved = true;
    const a3 = d3.start.matrixTransform(d3.matrix), b3 = new DOMPoint(e6.clientX, e6.clientY).matrixTransform(d3.matrix);
    d3.plan = [clamp2(d3.origin[0] + b3.x - a3.x, -this.scene.size[0] / 2 - 0.15, this.scene.size[0] / 2 + 0.15), clamp2(d3.origin[1] + b3.y - a3.y, -this.scene.size[1] / 2 - 0.15, this.scene.size[1] / 2 + 0.15)].map((v3) => Math.round(v3 * 100) / 100);
    const p4 = new DOMPoint(...d3.plan).matrixTransform(d3.screen), r6 = this.renderRoot.querySelector(".stage").getBoundingClientRect();
    d3.el.style.left = clamp2((p4.x - r6.x) / r6.width * 100, 5, 95) + "%";
    d3.el.style.top = clamp2((p4.y - r6.y) / r6.height * 100, 8, 87) + "%";
  }
  _markerUp(e6, cancel = false) {
    const d3 = this._markerDrag;
    if (!d3 || d3.pointerId !== e6.pointerId) return;
    e6.stopPropagation();
    this._markerDrag = null;
    if (d3.el.hasPointerCapture(e6.pointerId)) d3.el.releasePointerCapture(e6.pointerId);
    d3.el.style.cssText = d3.style;
    if (!cancel && d3.moved) this.dispatchEvent(new CustomEvent("room-marker-moved", { detail: { key: d3.key, plan: d3.plan }, bubbles: true, composed: true }));
  }
  _markerKey(e6, h5) {
    if (!this.editMode || !this.editMarkers) return;
    const step = e6.shiftKey ? 0.01 : 0.05, delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e6.key];
    if (!delta) return;
    e6.preventDefault();
    e6.stopPropagation();
    const current = this.scene.hotspots.find((x2) => x2.key === h5.key) || h5, plan = roomPlanAnchor(this.scene, current).map((v3, i7) => Math.round((v3 + delta[i7]) * 100) / 100);
    this._markerSelected(h5.key);
    this.dispatchEvent(new CustomEvent("room-marker-moved", { detail: { key: h5.key, plan }, bubbles: true, composed: true }));
  }
  _top() {
    const [w2, d3] = this.scene.size;
    return w`<svg class="top" viewBox=${`${(-w2 / 2 - 0.2) / this.zoom} ${(-d3 / 2 - 0.2) / this.zoom} ${(w2 + 0.4) / this.zoom} ${(d3 + 0.4) / this.zoom}`} role="img" aria-label="Plan 2D meublé de la pièce">${this.scene.outline ? w`<polygon points=${this.scene.outline.map((p4) => p4.join(",")).join(" ")} fill="#e4e3da"/>` : w`<rect x=${-w2 / 2} y=${-d3 / 2} width=${w2} height=${d3} fill="#e4e3da" rx=".04"/>`}${this.scene.objects.filter((o9) => this.editMode && !this.editMarkers ? !o9.locked : !["ring", "poster", "lines", "blocks", "tv", "window", "door", "slope", "camera", "lamp", "backlight", "floor-heat", "monitor"].includes(o9.type)).map((o9) => w`<g data-room-object=${this.scene.objects.indexOf(o9)} class=${!this.editMarkers && this.selectedObject === this.scene.objects.indexOf(o9) ? "chosen" : ""} @pointerdown=${(e6) => this._objectDown(e6, o9)} @pointermove=${this._objectMove} @pointerup=${this._objectUp} @pointercancel=${(e6) => this._objectUp(e6, true)} @keydown=${(e6) => this._objectKey(e6, o9)} @click=${() => {
      if (this.editMode && !this.editMarkers) this.dispatchEvent(new CustomEvent("room-object-selected", { detail: { index: this.scene.objects.indexOf(o9) }, bubbles: true, composed: true }));
      else if (!this.editMode && (o9.select || o9.bind)) this._select(o9.select || o9.bind);
    }} role=${!this.editMarkers && (this.editMode || o9.bind) ? "button" : A} tabindex=${!this.editMarkers && (this.editMode || o9.bind) ? 0 : A} aria-label=${o9.label || o9.type} transform=${`translate(${o9.at[0]} ${o9.at[2]}) rotate(${-(o9.rotation || 0)})`}>${o9.type === "chair" ? w`<g transform=${`scale(${o9.size[0] / 0.65} ${o9.size[2] / 0.65})`}><circle r=".24" fill="#c1c9c7"/><path d="M-.23 -.13Q0 -.30 .23 -.13" fill="none" stroke="#8d9b9b" stroke-width=".065"/><path d="M-.30 -.04V.17M.30 -.04V.17M0 .25V.34M-.28 .28L-.19 .20M.28 .28L.19 .20" stroke="#889695" stroke-width=".035" stroke-linecap="round"/></g>` : w`<rect class="object" x=${-o9.size[0] / 2} y=${o9.type === "wardrobe-inset" ? -0.035 : -o9.size[2] / 2} width=${o9.size[0]} height=${o9.type === "wardrobe-inset" ? 0.07 : o9.size[2]} fill=${o9.type === "bed" ? "#f7f5eb" : o9.color || "#a9b6b6"} rx=${o9.type === "bed" ? ".08" : ".025"}/>`}${o9.type === "bed" ? w`<rect x=${-o9.size[0] * 0.44} y=${-o9.size[2] * 0.43} width=${o9.size[0] * 0.4} height=".4" rx=".06" fill="#d0d5d2"/><rect x=".05" y=${-o9.size[2] * 0.43} width=${o9.size[0] * 0.4} height=".4" rx=".06" fill="#d0d5d2"/>` : A}</g>`)}<path class="wall" d=${this.scene.outline ? "M" + this.scene.outline.map((p4) => p4.join(" ")).join("L") + "Z" : `M${-w2 / 2} ${d3 / 2}V${-d3 / 2}H${w2 / 2}V${d3 / 2}Z`}/>${this.scene.objects.filter((o9) => o9.type === "window" || o9.type === "door").map((o9) => w`<g transform=${`translate(${o9.at[0]} ${o9.at[2]}) rotate(${-(o9.rotation || 0)})`}><rect x=${-o9.size[0] / 2} y="-.04" width=${o9.size[0]} height=".08" fill=${o9.type === "window" ? "#6fb1c6" : "#b7a787"}/></g>`)}</svg>`;
  }
  render() {
    if (!this.scene) return A;
    const lighting = roomLighting(this.scene, this.signals, this.environment), bg = lighting.background;
    return b2`<div style=${this.mode === "3d" && !this._failed ? `background:radial-gradient(ellipse at 50% 35%,rgb(${bg.map((v3) => Math.min(255, v3 + 18)).join(",")}),rgb(${bg.join(",")}));--scene-caption:${bg[0] < 120 ? "#d6e2ef" : "#405563"}` : A} class=${"stage " + (this.mode === "3d" && !this._failed ? "is-3d" : "is-2d")} @pointerdown=${this._down} @pointermove=${this._move} @pointerup=${this._up} @pointercancel=${this._up} @wheel=${(e6) => {
      if (e6.ctrlKey) {
        e6.preventDefault();
        this._zoom(e6.deltaY > 0 ? -0.08 : 0.08);
      }
    }}>${this.mode === "2d" || this._failed ? this._top() : b2`<canvas aria-label="Vue tridimensionnelle de la pièce"></canvas>`}<span class="scale">${this.mode === "2d" || this._failed ? "PLAN MEUBLÉ" : "VUE 3D · " + lighting.label.toUpperCase()}</span>${(this.mode === "2d" || this._failed || this.showMarkers) && !this.editMode || this.mode === "2d" && this.editMode && this.editMarkers ? this._positions.map((h5) => {
      const s6 = this.signals?.[h5.key], on = ["on", "playing", "heat"].includes(s6?.state);
      return b2`<button class=${"hotspot " + (this.editMarkers ? "editing " : "") + (on ? "on " : "") + (this.activeKey === h5.key ? "selected " : "") + (!s6 || ["unknown", "unavailable"].includes(s6.state) ? "unavailable" : "")} style=${`left:${clamp2(h5.x, 5, 95)}%;top:${clamp2(h5.y, 8, 87)}%`} aria-label=${h5.label} @pointerdown=${(e6) => this._markerDown(e6, h5)} @pointermove=${this._markerMove} @pointerup=${this._markerUp} @pointercancel=${(e6) => this._markerUp(e6, true)} @keydown=${(e6) => this._markerKey(e6, h5)} @click=${(e6) => {
        if (this.editMode) {
          e6.stopPropagation();
          this._markerSelected(h5.key);
        } else this._select(h5.key);
      }} data-scene-hotspot=${h5.key}><ha-icon icon=${h5.icon || "mdi:circle-outline"}></ha-icon><span class=${(h5.y > 67 ? "above " : "") + (h5.x < 32 ? "near-left" : h5.x > 68 ? "near-right" : "")}>${h5.label}</span></button>`;
    }) : A}${this.activeKey && this.mode === "3d" && !this.showMarkers ? b2`<span class="selected-label" role="status">${this.scene.hotspots.find((h5) => h5.key === this.activeKey)?.label}</span>` : A}<div class="tools" role="group" aria-label="Caméra de la pièce"><button aria-label="Réduire la pièce" @click=${() => this._zoom(-0.15)}>−</button><button aria-label="Agrandir la pièce" @click=${() => this._zoom(0.15)}>+</button><button aria-label="Recentrer la pièce" @click=${() => {
      this.yaw = this.scene.camera?.yaw ?? -0.57;
      this.pitch = this.scene.camera?.pitch ?? 0.83;
      this.zoom = this._initialZoom();
      this.requestUpdate();
      this._requestDraw();
    }}>↺</button>${this.mode === "3d" && !this._failed ? b2`<button aria-label="Tourner la pièce" @click=${() => {
      this.yaw += Math.PI / 2;
      this._requestDraw();
    }}>↻</button><button data-walls aria-pressed=${this.wallMode !== "solid"} aria-label="Masquage automatique des murs" @click=${() => this.wallMode = this.wallMode === "solid" ? "auto" : "solid"}>Murs</button>` : A}</div><span class="hint">${this.editMarkers ? "Glisser un repère · flèches : 5 cm" : this.mode === "3d" && !this._failed ? "Toucher un objet · glisser pour tourner" : "Toucher un équipement pour le commander"}</span></div>${this._failed ? b2`<p class="fallback">La vue 2D reste disponible sur cet appareil.</p>` : A}`;
  }
};
if (!customElements.get("home-plan-room-scene")) customElements.define("home-plan-room-scene", HomePlanRoomScene);

// src/candidate/home-plan-room-groups.js
var ENTITY = /^[a-z_]+\.[a-z0-9_]+$/;
var unavailable2 = (s6) => !s6 || ["unknown", "unavailable"].includes(s6.state);
function expandGroup(entity, getState, domain = entity?.split(".")[0]) {
  const found = /* @__PURE__ */ new Set(), seen = /* @__PURE__ */ new Set(), path = /* @__PURE__ */ new Set();
  let complete = true;
  const visit = (id) => {
    if (!ENTITY.test(id || "") || !id.startsWith(domain + ".") || path.has(id)) {
      complete = false;
      return;
    }
    if (seen.has(id)) return;
    if (seen.size >= 200) {
      complete = false;
      return;
    }
    seen.add(id);
    path.add(id);
    const members = getState(id)?.attributes?.entity_id;
    if (Array.isArray(members) && members.length) members.forEach(visit);
    else found.add(id);
    path.delete(id);
  };
  visit(entity);
  return { ids: [...found], complete };
}
function exactGroup(entity, ids, getState) {
  if (!entity || !Array.isArray(getState(entity)?.attributes?.entity_id)) return false;
  const { ids: leaves, complete } = expandGroup(entity, getState);
  return complete && leaves.length === ids.length && leaves.every((id) => ids.includes(id));
}
function roomGroupSummary(kind, ids, getState, position) {
  let count2 = 0, unknown = 0;
  const unique = [...new Set(ids)];
  for (const id of unique) {
    const s6 = getState(id);
    if (unavailable2(s6)) {
      unknown++;
      continue;
    }
    if (kind === "covers") {
      const p4 = position?.(id);
      if (typeof p4 === "number" && Number.isFinite(p4)) {
        if (p4 > 0) count2++;
      } else if (["open", "opening", "closing"].includes(s6.state)) count2++;
      else if (s6.state !== "closed") unknown++;
    } else if (s6.state === "on") count2++;
    else if (s6.state !== "off") unknown++;
  }
  const noun = { lights: "allumées", covers: "ouverts", openings: "ouvertes" }[kind];
  return { count: count2, total: unique.length, unknown, active: count2 > 0, text: unknown === unique.length ? "État inconnu" : `${count2}/${unique.length} ${noun}${unknown ? " · " + unknown + " indispo." : ""}` };
}

// src/candidate/home-plan-room-editor.js
var HomePlanRoomEditor = class extends i4 {
  static properties = { hass: {}, room: {}, _scene: { state: true }, _index: { state: true }, _view: { state: true }, _error: { state: true }, _group: { state: true }, _binding: { state: true }, _target: { state: true } };
  static styles = i`:host{display:block}.panel{display:grid;gap:12px;min-width:0}.panel>*{min-width:0;max-width:100%}.grid>*{min-width:0}.actions button{min-width:0}.intro{font-size:12px;line-height:1.5;color:var(--secondary-text-color)}.toolbar{display:flex;gap:6px;flex-wrap:wrap}.toolbar button{flex:1 1 80px;font-size:12px;padding:8px 6px}code{overflow-wrap:anywhere}button,select,input{font:inherit;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color,#d3dce4);border-radius:9px;min-height:44px;padding:8px;box-sizing:border-box}button{cursor:pointer}button[aria-pressed=true]{background:var(--primary-color,#2c679e);color:var(--text-primary-color,#fff)}button:disabled{opacity:.4}.fields{display:grid;gap:10px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}label{display:grid;gap:5px;font-size:12px}input,select{width:100%;min-width:0}.check{display:flex;align-items:center;gap:8px}.check input{width:auto}h4{font-size:14px;margin:5px 0}.status{font-size:12px;color:var(--secondary-text-color)}.error{color:var(--error-color)}.actions{display:flex;gap:8px}.actions>*{flex:1}home-plan-room-scene{max-width:620px;width:100%;margin:auto}.note{padding:10px;border-radius:10px;background:var(--secondary-background-color)}@media(max-width:420px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  constructor() {
    super();
    this._index = 0;
    this._view = "2d";
    this._target = "objects";
    this._group = true;
    this._error = "";
    this._revision = 0;
  }
  connectedCallback() {
    super.connectedCallback();
    this._load();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._abort?.abort();
    this._revision++;
  }
  updated(changed) {
    if (changed.has("room")) this._load();
  }
  async _load() {
    if (!this.isConnected || !this.room) return;
    const source2 = this.room.scene || this.room.scene_url;
    if (source2 === this._source) return;
    this._source = source2;
    this._abort?.abort();
    const abort = new AbortController();
    this._abort = abort;
    const revision = ++this._revision;
    this._error = "";
    try {
      let scene = this.room.scene;
      if (!scene) {
        const u5 = new URL(this.room.scene_url, location.origin);
        if (u5.origin !== location.origin || !u5.pathname.startsWith("/local/")) throw Error("Choisissez un modèle local.");
        const response = await fetch(u5, { signal: abort.signal });
        if (!response.ok) throw Error(`Modèle : HTTP ${response.status}`);
        const text3 = await response.text();
        if (text3.length > 1e6) throw Error("Modèle trop volumineux.");
        scene = JSON.parse(text3);
      }
      validateRoomScene(scene);
      if (abort.signal.aborted || revision !== this._revision || !this.isConnected) return;
      this._scene = structuredClone(scene);
      this._index = Math.min(this._index, scene.objects.length - 1);
      if (scene.objects[this._index]?.locked) this._index = scene.objects.findIndex((o9) => !o9.locked);
      if (!scene.hotspots.some((h5) => h5.key === this._binding)) this._binding = "";
    } catch (e6) {
      if (!abort.signal.aborted && revision === this._revision) this._error = e6.message;
    }
  }
  _save(scene) {
    try {
      validateRoomScene(scene);
    } catch (e6) {
      this._error = e6.message;
      return;
    }
    this._scene = scene;
    this._source = scene;
    this.dispatchEvent(new CustomEvent("room-scene-changed", { detail: { scene }, bubbles: true, composed: true }));
  }
  _patch(patch) {
    const selected = this._scene?.objects[this._index];
    if (!selected || selected.locked) return;
    const scene = structuredClone(this._scene), target = scene.objects[this._index];
    if (patch.at && patch.at.some((v3) => !Number.isFinite(v3))) return;
    if (patch.at && this._group && target.group) {
      const delta = patch.at.map((v3, i7) => v3 - target.at[i7]);
      for (const [i7, o9] of scene.objects.entries()) if (i7 !== this._index && o9.group === target.group && !o9.locked) o9.at = o9.at.map((v3, j2) => Math.round((v3 + delta[j2]) * 100) / 100);
    }
    if (patch.rotation !== void 0 && this._group && target.group) {
      const delta = (patch.rotation - (target.rotation || 0)) * Math.PI / 180;
      for (const [i7, o9] of scene.objects.entries()) if (i7 !== this._index && o9.group === target.group && !o9.locked) {
        const x2 = o9.at[0] - target.at[0], z2 = o9.at[2] - target.at[2];
        o9.at = [target.at[0] + x2 * Math.cos(delta) + z2 * Math.sin(delta), o9.at[1], target.at[2] - x2 * Math.sin(delta) + z2 * Math.cos(delta)];
        o9.rotation = (o9.rotation || 0) + patch.rotation - (target.rotation || 0);
      }
    }
    Object.assign(target, patch);
    this._save(scene);
  }
  _value(field, index, value) {
    const o9 = this._scene.objects[this._index], a3 = [...o9[field]], n7 = Number(value);
    if (!Number.isFinite(n7)) return;
    a3[index] = n7;
    this._patch({ [field]: a3 });
  }
  _bindings(key, value) {
    const entities = { ...this.room.scene_entities };
    if (value) entities[key] = value;
    else delete entities[key];
    this.dispatchEvent(new CustomEvent("room-binding-changed", { detail: { entities }, bubbles: true, composed: true }));
  }
  _setCamera() {
    const r6 = this.renderRoot.querySelector("home-plan-room-scene");
    if (r6) this._save({ ...this._scene, camera: { ...this._scene.camera, yaw: r6.yaw, pitch: r6.pitch, zoom: r6.zoom } });
  }
  _moveMarker(key, plan) {
    if (!Array.isArray(plan) || plan.length !== 2 || plan.some((v3) => !Number.isFinite(v3))) return;
    const scene = structuredClone(this._scene), h5 = scene.hotspots.find((h6) => h6.key === key);
    if (!h5) return;
    h5.plan = plan.map((v3) => Math.round(v3 * 100) / 100);
    this._binding = key;
    this._save(scene);
  }
  _resetMarker(key) {
    const scene = structuredClone(this._scene), h5 = scene.hotspots.find((h6) => h6.key === key);
    if (!h5) return;
    delete h5.plan;
    this._save(scene);
  }
  render() {
    const scene = this._scene, o9 = scene?.objects[this._index], keys2 = scene?.hotspots || [], markers = this._view === "2d" && this._target === "markers", key = this._binding || o9?.select || o9?.bind || keys2[0]?.key, h5 = keys2.find((h6) => h6.key === key), plan = h5 ? roomPlanAnchor(scene, h5) : [0, 0];
    return b2`<div class="panel">
   <p class="intro">Choisir <strong>Meubles 2D</strong> pour le mobilier ou <strong>Équipements 2D</strong> pour les icônes. Glisser sur le plan, ou utiliser les flèches du clavier par pas de 5 cm (Maj : 1 cm pour les repères). Cliquer sur <strong>Enregistrer</strong> dans l’éditeur Home Assistant pour conserver les réglages.</p>
   <div class="toolbar" role="group" aria-label="Configuration de la pièce">
    <button data-room-editor-view="2d" aria-pressed=${this._view === "2d" && !markers} @click=${() => {
      this._view = "2d";
      this._target = "objects";
    }}>Meubles 2D</button>
    <button data-room-editor-view="markers" aria-pressed=${markers} @click=${() => {
      this._view = "2d";
      this._target = "markers";
    }}>Équipements 2D</button>
    <button data-room-editor-view="3d" aria-pressed=${this._view === "3d"} @click=${() => {
      this._view = "3d";
      this._target = "objects";
    }}>Aperçu 3D</button>
   </div>
   ${this._error ? b2`<p class="error" role="alert">${this._error}</p>` : A}
   ${scene ? b2`
    <home-plan-room-scene .scene=${scene} .mode=${this._view} .editMode=${true} .editMarkers=${markers} .activeKey=${markers ? key : void 0} .selectedObject=${this._index}
     .environment=${{ sun: this.hass?.states?.[this.room.scene_sun_entity || "sun.sun"] }} .signals=${Object.fromEntries(Object.entries(this.room.scene_entities || {}).map(([k2, id]) => [k2, this.hass?.states?.[id]]))}
     @room-object-selected=${(e6) => {
      e6.stopPropagation();
      this._index = e6.detail.index;
      this._binding = "";
    }}
     @room-object-moved=${(e6) => {
      e6.stopPropagation();
      this._index = e6.detail.index;
      this._patch({ at: e6.detail.at });
    }}
     @room-marker-selected=${(e6) => {
      e6.stopPropagation();
      this._binding = e6.detail.key;
    }}
     @room-marker-moved=${(e6) => {
      e6.stopPropagation();
      this._moveMarker(e6.detail.key, e6.detail.plan);
    }}></home-plan-room-scene>
    ${markers ? b2`
     <label>Repère d’équipement<select data-room-marker-picker .value=${key || ""} @change=${(e6) => this._binding = e6.target.value}>${keys2.map((k2) => b2`<option value=${k2.key}>${k2.label}</option>`)}</select></label>
     ${h5 ? b2`<div class="grid">${[0, 1].map((i7) => b2`<label>Position ${i7 ? "Y" : "X"} du repère (m)<input data-room-marker-field=${i7} type="number" step="0.01" .value=${String(plan[i7])} @change=${(e6) => {
      const next = [...plan];
      next[i7] = Number(e6.target.value);
      this._moveMarker(key, next);
    }}></label>`)}</div>
      <button data-marker-reset ?disabled=${!h5.plan} @click=${() => this._resetMarker(key)}>Replacer sur l’objet</button>
      <p class="status note">Ces coordonnées règlent l’icône du plan 2D. La sélection 3D reste attachée à l’objet. <strong>Replacer sur l’objet</strong> rétablit le suivi automatique de sa position.</p>` : b2`<p class="status">Aucun repère dans ce modèle.</p>`}
    ` : b2`
     <label>Objet<select data-room-object-picker .value=${String(this._index)} @change=${(e6) => {
      this._index = Number(e6.target.value);
      this._binding = "";
    }}>${scene.objects.map((obj, i7) => !obj.locked ? b2`<option value=${String(i7)}>${obj.label || obj.id || obj.type}</option>` : A)}</select></label>
     ${o9 ? b2`<h4>${o9.label || o9.id || o9.type}</h4>${o9.locked ? b2`<p class="status">Élément d’architecture conservé. Choisir un meuble ou un équipement.</p>` : b2`
      <label class="check"><input type="checkbox" .checked=${this._group} @change=${(e6) => this._group = e6.target.checked}>Déplacer / faire pivoter l’ensemble associé ${o9.group ? "(" + o9.group + ")" : ""}</label>
      <div class="grid">${[["at", 0, "Position X (m)"], ["at", 2, "Position Y du plan (m)"], ["at", 1, "Hauteur au sol (m)"], ["size", 0, "Largeur (m)"], ["size", 2, "Profondeur (m)"], ["size", 1, "Hauteur (m)"]].map(([field, i7, label2]) => b2`<label>${label2}<input data-object-field=${field + "-" + i7} type="number" step="0.05" .value=${String(o9[field][i7])} @change=${(e6) => this._value(field, i7, e6.target.value)}></label>`)}
       <label>Rotation (°)<input data-object-rotation type="number" step="5" .value=${String(o9.rotation || 0)} @change=${(e6) => {
      if (Number.isFinite(Number(e6.target.value))) this._patch({ rotation: Number(e6.target.value) });
    }}></label>
       ${o9.type === "lamp" ? b2`<label>Type de lampe<select data-lamp-style .value=${o9.lamp_style || "standard"} @change=${(e6) => this._patch({ lamp_style: e6.target.value })}><option value="standard">Lampe de bureau</option><option value="photography">Spot de photographie sur pied</option><option value="clip">Liseuse à pince</option></select></label>` : A}
       <label>Couleur<input type="color" .value=${o9.color || "#b5bebd"} @change=${(e6) => this._patch({ color: e6.target.value })}></label>
      </div>`}` : A}
    `}
    <h4>Association Home Assistant</h4>
    ${!markers ? b2`<label>Composant<select data-room-binding-key .value=${key || ""} @change=${(e6) => this._binding = e6.target.value}>${keys2.map((k2) => b2`<option value=${k2.key}>${k2.label}</option>`)}</select></label>` : A}
    ${key ? b2`
     <ha-form .hass=${this.hass} .data=${{ entity: this.room.scene_entities?.[key] || "" }} .schema=${[{ name: "entity", selector: { entity: {} } }]} .computeLabel=${() => h5?.label || "Équipement"} @value-changed=${(e6) => {
      e6.stopPropagation();
      this._bindings(key, e6.detail.value.entity);
    }}></ha-form>
     <label>États qui animent le composant<input data-room-active-states .value=${(h5?.states || ["on", "playing", "paused", "buffering"]).join(", ")} @change=${(e6) => {
      const states = e6.target.value.split(",").map((v3) => v3.trim()).filter(Boolean), next = structuredClone(scene);
      next.hotspots = next.hotspots.map((x2) => x2.key === key ? { ...x2, states } : x2);
      this._save(next);
    }}></label>
     <p class="status">Exemple : <code>home</code> pour une présence réseau de PC. Une présence réseau ne confirme pas à elle seule l’alimentation de l’ordinateur.</p>` : A}
    <label class="check"><input data-camera-fit type="checkbox" .checked=${!!scene.camera?.fit} @change=${(e6) => this._save({ ...scene, camera: { ...scene.camera, fit: e6.target.checked } })}>Adapter le cadrage à l’écran</label>
    <div class="actions"><button ?disabled=${this._view !== "3d"} @click=${this._setCamera}>Garder ce cadrage</button><button ?disabled=${!this.room.scene_url} @click=${() => this.dispatchEvent(new CustomEvent("room-scene-reset", { bubbles: true, composed: true }))}>Rétablir le modèle initial</button></div>
    <p class="status note">Cet éditeur modifie la scène et ses associations. Il ne commande aucun appareil.</p>
   ` : b2`<p class="status">Chargement du modèle…</p>`}
  </div>`;
  }
};
if (!customElements.get("home-plan-room-editor")) customElements.define("home-plan-room-editor", HomePlanRoomEditor);

// src/candidate/home-plan-pc-layout.js
var TYPE = "custom:home-plan-card";
var SETUP = "custom:home-plan-pc-setup";
var idOK = (v3) => typeof v3 === "string" && /^[a-f0-9]{32}$/.test(v3);
var fold = (v3) => String(v3 || "").trim().toLocaleLowerCase("fr");
function validatePCProfiles(profiles3) {
  if (!Array.isArray(profiles3) || !profiles3.length || profiles3.length > 4) throw Error("Profils PC invalides.");
  const keys2 = /* @__PURE__ */ new Set(), names = /* @__PURE__ */ new Set(), logins = /* @__PURE__ */ new Set();
  for (const p4 of profiles3) {
    if (!p4 || typeof p4.room_id !== "string" || !/^[-a-z0-9_]{1,60}$/.test(p4.room_id) || typeof p4.name !== "string" || !p4.name.trim() || p4.name.length > 80 || typeof p4.username !== "string" || !/^[a-z0-9_.-]{3,60}$/.test(p4.username) || p4.user_id && !idOK(p4.user_id) || keys2.has(p4.room_id) || names.has(fold(p4.name)) || logins.has(p4.username)) throw Error("Profil PC invalide ou dupliqué.");
    keys2.add(p4.room_id);
    names.add(fold(p4.name));
    logins.add(p4.username);
  }
  return profiles3;
}
function arrangePersonalRoomSections(config, profiles3, { viewIndex = 0, removeSetup = false } = {}) {
  validatePCProfiles(profiles3);
  const next = structuredClone(config), view2 = next.views?.[viewIndex];
  if (!Array.isArray(view2?.sections)) throw Error("Vue Aperçu introuvable.");
  const chosen = profiles3.map((p4) => {
    const matches = view2.sections.flatMap((s6) => s6.cards || []).filter((c6) => c6.type === TYPE && c6.room_only === true && c6.start_room === p4.room_id);
    if (matches.length !== 1) throw Error("Une seule carte personnelle est requise par pièce.");
    return { profile: p4, card: matches[0] };
  });
  const selected = new Set(chosen.map((x2) => x2.card)), rest = view2.sections.map((section) => ({ ...section, cards: (section.cards || []).filter((c6) => !selected.has(c6) && !(removeSetup && c6.type === SETUP)) })).filter((s6) => s6.cards.length);
  for (const section of rest) if (section.cards.some((c6) => c6.type === TYPE)) section.column_span = 2;
  const first = chosen.map(({ profile: p4, card }) => {
    const conditions = card.visibility || [], userCondition = conditions.find((c6) => c6.condition === "user"), users = [.../* @__PURE__ */ new Set([...userCondition?.users || [], ...p4.user_id ? [p4.user_id] : []])];
    if (!users.length || users.some((v3) => !idOK(v3))) throw Error("Utilisateurs de la pièce à vérifier.");
    card.visibility = [...conditions.filter((c6) => c6.condition !== "user"), { condition: "user", users }];
    card.grid_options = { ...card.grid_options, columns: "full", rows: "auto" };
    const room = card.rooms?.find((r6) => r6.id === p4.room_id);
    if (!room || !(room.scene || room.scene_url)) throw Error("Modèle 3D de la pièce introuvable.");
    room.default_view = "3d";
    return { type: "grid", column_span: 2, visibility: structuredClone(card.visibility), cards: [card] };
  });
  view2.sections = [...first, ...rest];
  return next;
}

// src/candidate/home-plan-pc-setup.js
var idOK2 = (v3) => typeof v3 === "string" && /^[a-f0-9]{32}$/.test(v3);
var fold2 = (v3) => String(v3 || "").trim().toLocaleLowerCase("fr");
var HomePlanPCSetup = class extends i4 {
  static getConfigElement() {
    return document.createElement("home-plan-pc-setup-editor");
  }
  static properties = { hass: {}, _open: { state: true }, _users: { state: true }, _loading: { state: true }, _busy: { state: true }, _error: { state: true }, _done: { state: true } };
  static styles = i`:host{display:block}ha-card{display:block;padding:14px 16px;border-radius:18px;background:var(--ha-card-background,var(--card-background-color));color:var(--primary-text-color)}header{display:flex;align-items:center;gap:12px}header>div{flex:1}h3{font-size:14px;margin:0 0 3px}p,small{font-size:12px;line-height:1.5;margin:0;color:var(--secondary-text-color)}button{min-height:44px;padding:8px 14px;border:0;border-radius:11px;background:var(--primary-color,#3674aa);color:var(--text-primary-color,#fff);font:600 12px system-ui;cursor:pointer}button:disabled{opacity:.5;cursor:default}.profiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0}.profile{padding:12px;border:1px solid var(--divider-color,#9ba5b93b);border-radius:13px;min-width:0}.profile strong{display:block;font-size:13px}.profile code{display:block;font-size:12px;color:var(--secondary-text-color);margin:5px 0 10px}label{display:grid;gap:6px;font-size:12px}input{width:100%;min-width:0;box-sizing:border-box;min-height:44px;padding:8px 10px;border:1px solid var(--divider-color,#9ba5b9);border-radius:9px;background:var(--card-background-color);color:var(--primary-text-color);font:16px system-ui}.actions{display:flex;justify-content:flex-end;gap:8px}.actions button:first-child{background:var(--secondary-background-color);color:var(--primary-text-color)}.error{margin-top:10px;color:var(--error-color,#c33)}.ready{color:var(--success-color,#3a8b69)}.note{margin:10px 0}@media(max-width:520px){.profiles{grid-template-columns:1fr}header{align-items:flex-start;flex-wrap:wrap}}`;
  constructor() {
    super();
    this._users = [];
    this._epoch = 0;
    this._requested = false;
    this._open = false;
    this._busy = false;
    this._loading = false;
    this._error = "";
  }
  setConfig(c6) {
    validatePCProfiles(c6.profiles);
    if (c6.view_index !== void 0 && (!Number.isInteger(c6.view_index) || c6.view_index < 0 || c6.view_index > 100)) throw Error("Vue invalide.");
    this._config = structuredClone(c6);
  }
  updated(changed) {
    if (changed.has("hass") && this.hass?.user?.is_admin && !this._requested && !this._loading) this._loadUsers();
  }
  disconnectedCallback() {
    this._epoch++;
    this._clearPasswords();
    super.disconnectedCallback();
  }
  async _loadUsers() {
    this._requested = true;
    this._loading = true;
    const epoch = this._epoch;
    try {
      const users = await this.hass.callWS({ type: "config/auth/list" });
      if (!Array.isArray(users)) throw Error("Liste des utilisateurs indisponible.");
      if (epoch !== this._epoch) return;
      this._users = users;
      this._loaded = true;
    } catch {
      if (epoch === this._epoch) this._error = "Impossible de vérifier les comptes. Réessaie depuis un compte administrateur.";
    } finally {
      if (epoch === this._epoch) this._loading = false;
    }
  }
  _existing(p4, users = this._users) {
    const matches = users.filter((u6) => fold2(u6.name) === fold2(p4.name));
    if (matches.length > 1) throw Error("Plusieurs comptes portent ce nom.");
    const u5 = matches[0];
    if (u5 && (u5.system_generated || u5.is_owner || u5.group_ids?.includes("system-admin") || !u5.group_ids?.includes("system-users") || u5.is_active === false)) throw Error("Ce nom correspond à un compte à conserver. Choisir un autre nom dans la configuration.");
    if (u5 && this._hasLogin(u5) && u5.username !== p4.username) throw Error("Un compte de ce nom utilise un autre identifiant. Vérifie la configuration avant de continuer.");
    return u5;
  }
  _hasLogin(u5) {
    return u5?.credentials?.some((c6) => c6.type === "homeassistant");
  }
  _clearPasswords() {
    for (const el of this.renderRoot?.querySelectorAll("input[type=password]") || []) el.value = "";
  }
  async _submit(e6) {
    e6?.preventDefault();
    if (!this.hass?.user?.is_admin || this._busy) return;
    this._error = "";
    this._busy = true;
    const secrets = this._config.profiles.map((p4, i7) => ({ profile: p4, password: this.renderRoot.querySelector(`[data-password="${i7}"]`)?.value || "" }));
    this._clearPasswords();
    try {
      const users = await this.hass.callWS({ type: "config/auth/list" });
      if (!Array.isArray(users)) throw Error("Liste des utilisateurs indisponible.");
      for (const { profile: p4, password } of secrets) if (!this._hasLogin(this._existing(p4, users)) && (password.length < 12 || password.length > 128)) throw Error("Choisis un mot de passe de 12 à 128 caractères pour chaque nouveau compte.");
      const profiles3 = [];
      for (const secret of secrets) {
        const p4 = secret.profile;
        let user = this._existing(p4, users);
        if (!user) {
          const created = await this.hass.callWS({ type: "config/auth/create", name: p4.name, group_ids: ["system-users"], local_only: false });
          user = created?.user;
          if (!idOK2(user?.id)) throw Error("La création doit être vérifiée avant de continuer.");
          users.push(user);
        }
        if (!this._hasLogin(user)) {
          await this.hass.callWS({ type: "config/auth_provider/homeassistant/create", user_id: user.id, username: p4.username, password: secret.password });
          user.credentials = [...user.credentials || [], { type: "homeassistant" }];
          user.username = p4.username;
        }
        profiles3.push({ ...p4, user_id: user.id });
      }
      const latest = await this.hass.callWS({ type: "lovelace/config" }), next = arrangePersonalRoomSections(latest, profiles3, { viewIndex: this._config.view_index || 0, removeSetup: true });
      const check3 = await this.hass.callWS({ type: "lovelace/config" });
      if (JSON.stringify(latest) !== JSON.stringify(check3)) throw Error("Les comptes sont prêts ; Aperçu a changé. Relance l’association pour conserver ces modifications.");
      await this.hass.callWS({ type: "lovelace/config/save", config: next });
      this._done = true;
      this._users = users;
    } catch (error) {
      this._error = (error?.message || "La demande n’a pas pu être confirmée.") + " Les comptes déjà créés seront conservés lors de la prochaine vérification.";
      this._loaded = false;
    } finally {
      secrets.forEach((s6) => s6.password = "");
      this._clearPasswords();
      this._busy = false;
    }
  }
  render() {
    if (!this._config || !this.hass?.user?.is_admin) return A;
    let existing = [], availabilityError = "";
    try {
      existing = this._config.profiles.map((p4) => this._existing(p4));
    } catch (e6) {
      availabilityError = e6.message;
    }
    return b2`<ha-card><header><div><h3>Comptes des PC</h3><p>Chaque PC ouvre sa chambre en 3D, en premier dans Aperçu.</p></div>${this._done ? b2`<strong class="ready">Comptes et accueil prêts</strong>` : b2`<button data-pc-open ?disabled=${this._loading || this._busy} @click=${() => {
      this._open = !this._open;
      if (!this._loaded) this._loadUsers();
    }}>Configurer les PC</button>`}</header>
   ${this._open && !this._done ? b2`<form @submit=${this._submit}><div class="profiles">${this._config.profiles.map((p4, i7) => b2`<div class="profile"><strong>${p4.name}</strong><code>${p4.username}</code>${this._hasLogin(existing[i7]) ? b2`<small class="ready">Compte existant conservé</small>` : b2`<label>Choisir le mot de passe<input data-password=${i7} aria-label=${"Mot de passe de " + p4.name} type="password" autocomplete="new-password" minlength="12" maxlength="128" required ?disabled=${this._busy}></label>`}</div>`)}</div><p class="note">Comptes utilisateur sans droits administrateur. Les mots de passe sont envoyés uniquement à Home Assistant. Les cartes seront placées sur deux colonnes et cet assistant disparaîtra.</p><div class="actions"><button type="button" ?disabled=${this._busy} @click=${() => {
      this._open = false;
      this._clearPasswords();
    }}>Annuler</button><button data-pc-submit type="submit" ?disabled=${this._busy || this._loading}>${this._busy ? "Configuration…" : "Créer et associer les PC"}</button></div></form>` : A}${this._error || availabilityError ? b2`<p class="error" role="alert">${this._error || availabilityError}</p>` : A}</ha-card>`;
  }
};
if (!customElements.get("home-plan-pc-setup")) customElements.define("home-plan-pc-setup", HomePlanPCSetup);
var HomePlanPCSetupEditor = class extends i4 {
  static properties = { hass: {}, _config: { state: true }, _error: { state: true } };
  static styles = i`:host{display:block}fieldset{border:1px solid var(--divider-color,#aaa);border-radius:12px;margin:12px 0;padding:12px}legend{font-size:13px}label{display:grid;gap:5px;margin:8px 0;font-size:12px}input{box-sizing:border-box;width:100%;min-height:44px;padding:8px;border:1px solid var(--divider-color,#aaa);border-radius:8px;font:14px system-ui;color:var(--primary-text-color);background:var(--card-background-color)}p,a{font-size:12px;line-height:1.5}.error{color:var(--error-color,#c33)}`;
  setConfig(c6) {
    this._config = structuredClone(c6);
    this._error = "";
  }
  _change(i7, key, value) {
    const config = structuredClone(this._config);
    config.profiles[i7][key] = value;
    this._config = config;
    try {
      validatePCProfiles(config.profiles);
      this._error = "";
      this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
    } catch (e6) {
      this._error = e6.message;
    }
  }
  render() {
    if (!this._config) return A;
    return b2`<p>Associer les comptes PC aux cartes personnelles déjà présentes dans Aperçu. Les mots de passe ne font jamais partie de la configuration.</p>${this._config.profiles.map((p4, i7) => b2`<fieldset><legend>Compte ${i7 + 1}</legend>${[["name", "Nom du compte"], ["username", "Identifiant de connexion"], ["room_id", "Identifiant de la pièce"]].map(([key, label2]) => b2`<label>${label2}<input .value=${p4[key] || ""} @change=${(e6) => this._change(i7, key, e6.target.value.trim())}></label>`)}</fieldset>`)}${this._error ? b2`<p class="error" role="alert">${this._error}</p>` : A}<a href="https://github.com/smornierHA/ha-board/blob/feat/plan-room-setup-20261031/docs/HOME-PLAN.md" target="_blank" rel="noopener noreferrer">Guide des comptes PC</a>`;
  }
};
if (!customElements.get("home-plan-pc-setup-editor")) customElements.define("home-plan-pc-setup-editor", HomePlanPCSetupEditor);

// src/candidate/home-plan-card.js
var VERSION = "0.18.0-rc.8";
var ENTITY2 = /^[a-z_]+\.[a-z0-9_]+$/;
var BAD2 = /* @__PURE__ */ new Set(["unknown", "unavailable"]);
var OPEN_CLASSES = /* @__PURE__ */ new Set(["door", "window", "opening", "garage_door"]);
var MODES2 = [["", "home", "Pièces"], ["lights", "lightbulb", "Lumières"], ["temperature", "thermometer", "Temp."], ["openings", "door-open", "Ouvertures"], ["covers", "blinds", "Volets"]];
var ICON = { home: "mdi:home-outline", house: "mdi:home-outline", lightbulb: "mdi:lightbulb-outline", thermometer: "mdi:thermometer", "door-open": "mdi:door-open", blinds: "mdi:blinds-horizontal", sofa: "mdi:sofa-outline", waves: "mdi:pool", sun: "mdi:white-balance-sunny", armchair: "mdi:seat-outline", bath: "mdi:bathtub-outline", "washing-machine": "mdi:washing-machine", "cooking-pot": "mdi:countertop-outline", utensils: "mdi:silverware-fork-knife", "briefcase-business": "mdi:desk", "bed-double": "mdi:bed-outline", "door-closed": "mdi:door-closed", x: "mdi:close", "chevron-right": "mdi:chevron-right", "chevron-up": "mdi:chevron-up", "chevron-down": "mdi:chevron-down", square: "mdi:stop", "shield-check": "mdi:shield-check-outline", "circle-alert": "mdi:alert-circle-outline", tv: "mdi:television", bot: "mdi:robot-vacuum", refrigerator: "mdi:fridge-outline", "panels-top-left": "mdi:window-closed-variant", smoke: "mdi:smoke-detector-variant", plus: "mdi:plus", settings: "mdi:cog-outline" };
var icon5 = (name) => b2`<ha-icon icon=${ICON[name] || name || "mdi:circle-small"} aria-hidden="true"></ha-icon>`;
var copy2 = (value) => structuredClone(value);
var cardInstance = 0;
var LEVEL_FIELDS = ["floor", "level_name", "model", "model_url", "rooms", "apertures", "markers"];
function planLevels(config) {
  return [{ id: "primary", name: config.level_name || config.floor || "Niveau principal" }, ...(config.levels || []).map((l4) => ({ id: l4.id, name: l4.level_name || l4.floor || l4.id }))];
}
function levelConfig(config, id = "primary") {
  const result = { ...config, levels: [], _levelId: id };
  if (id === "primary") return result;
  const level = config.levels?.find((l4) => l4.id === id);
  if (!level) throw Error("Niveau introuvable.");
  for (const key of LEVEL_FIELDS) {
    delete result[key];
    if (level[key] !== void 0) result[key] = level[key];
  }
  for (const key of ["rooms", "apertures", "markers"]) result[key] ||= [];
  return result;
}
function validEntity(id) {
  return typeof id === "string" && ENTITY2.test(id);
}
function known3(state) {
  return !!state && !BAD2.has(state.state);
}
function coverPosition(state) {
  const n7 = state?.attributes?.current_position;
  return typeof n7 === "number" && Number.isFinite(n7) && n7 >= 0 && n7 <= 100 ? n7 : null;
}
function coverText(state) {
  if (!state) return "Entité introuvable";
  if (state.state === "unavailable") return "Indisponible";
  if (state.state === "opening") return "Ouverture…";
  if (state.state === "closing") return "Fermeture…";
  const p4 = coverPosition(state);
  return p4 === 0 ? "Fermé" : p4 === 100 ? "Ouvert" : p4 !== null ? `${p4} % ouvert` : state.state === "closed" ? "Fermé" : state.state === "open" ? "Ouvert · position inconnue" : "Position inconnue";
}
function validateConfig(config) {
  if (!config || typeof config !== "object") throw Error("Configuration du plan requise.");
  const result = copy2(config);
  validatePreferences(result, "home");
  for (const key of ["rooms", "apertures", "markers", "cover_options", "cover_groups", "notification_rules"]) {
    if (result[key] !== void 0 && !Array.isArray(result[key])) throw Error(`${key} doit être une liste.`);
    result[key] ||= [];
    if (result[key].length > 200) throw Error("Trop d’éléments dans le plan.");
    const seen = /* @__PURE__ */ new Set();
    for (const item of result[key]) {
      const identity = key === "cover_options" ? item.entity : item.id;
      if (!identity || typeof identity !== "string" || seen.has(identity)) throw Error(`Identifiant ${key} absent ou dupliqué.`);
      seen.add(identity);
      if (key === "notification_rules") {
        if (!validEntity(item.entity) || !["priority", "ready", "battery", "maintenance", "info", "ignore"].includes(item.level || "maintenance")) throw Error("Règle de signalement invalide.");
        if (item.fallback_for && (!Array.isArray(item.fallback_for) || item.fallback_for.some((id) => typeof id !== "string"))) throw Error("Règles détaillées invalides.");
        if (item.aliases && (!Array.isArray(item.aliases) || item.aliases.some((e6) => !validEntity(e6)))) throw Error("Alias de signalement invalide.");
        if (item.unless && (!validEntity(item.unless.entity) || !Array.isArray(item.unless.states))) throw Error("Exception de signalement invalide.");
        if (item.states && (!Array.isArray(item.states) || item.states.some((v3) => typeof v3 !== "string"))) throw Error("États de signalement invalides.");
        if (["below", "above"].some((k2) => item[k2] !== void 0 && !Number.isFinite(item[k2]))) throw Error("Seuil de signalement invalide.");
      }
      if (key === "cover_groups" && item.id === "current") throw Error("Identifiant de groupe réservé.");
      if (key === "cover_options" && item.max_position !== void 0 && (!Number.isFinite(item.max_position) || item.max_position < 1 || item.max_position > 100)) throw Error("Limite de course invalide.");
      for (const [field, value] of Object.entries(item)) if (field.endsWith("_entity") && value && !validEntity(value)) throw Error(`Entité invalide : ${field}`);
      if (item.entity && !validEntity(item.entity)) throw Error("Équipement de repère invalide.");
      if (key === "markers" && item.hide_when_unavailable !== void 0 && typeof item.hide_when_unavailable !== "boolean") throw Error("Visibilité de repère invalide.");
      if (key === "rooms") validatePreferences(item, "room");
      if (key === "rooms") validateHours(item);
      if (key === "rooms" && item.light_programs !== void 0) {
        const map = item.light_programs;
        if (!map || typeof map !== "object" || Array.isArray(map) || Object.entries(map).some(([light, sensor]) => !validEntity(light) || !light.startsWith("light.") || !validEntity(sensor) || !sensor.startsWith("sensor.")))
          throw Error("light_programs attend des lumières associées à des capteurs de programme.");
      }
      if (key === "markers") validatePreferences(item, "light");
      if (key === "rooms" && item.presence_entity && !item.presence_entity.startsWith("binary_sensor.")) throw Error("Le capteur de présence doit être binaire.");
      if (key === "markers" && item.off_deadline_entity && (!item.entity?.startsWith("light.") || item.schedule || !/^(sensor|input_datetime)\./.test(item.off_deadline_entity))) {
        throw Error("Une échéance datée nécessite une lumière sans programme et un capteur ou un assistant de date et heure.");
      }
      if (key === "markers" && item.schedule != null) {
        if (!item.entity?.startsWith("light.") || !item.status_entity?.startsWith("sensor.")) throw Error("Le repère programmé nécessite une lumière et son capteur de suivi.");
        const schedule2 = item.schedule;
        validateExtras(schedule2);
        if (!["weekday_entity", "weekend_entity", "off_entity", "extension_entity"].every((k2) => validEntity(schedule2[k2]) && schedule2[k2].startsWith("input_datetime.")) || !validEntity(schedule2.script_entity) || !schedule2.script_entity.startsWith("script.")) throw Error("Les quatre horaires et le script de prolongation sont requis.");
      }
      if (item.excluded_entities && (!Array.isArray(item.excluded_entities) || item.excluded_entities.some((e6) => !validEntity(e6)))) throw Error("Liste d’exclusions invalide.");
      if (item.climate_entities && (!Array.isArray(item.climate_entities) || item.climate_entities.some((e6) => !validEntity(e6) || !e6.startsWith("climate.")))) throw Error("Thermostats invalides.");
      for (const [key2, domain] of [["light_group", "light"], ["cover_group", "cover"], ["opening_group", "binary_sensor"]]) if (item[key2] !== void 0 && item[key2] !== "" && (!validEntity(item[key2]) || !item[key2].startsWith(domain + "."))) throw Error("Groupe de pièce invalide.");
      if (item.favorite_entities && (!Array.isArray(item.favorite_entities) || item.favorite_entities.some((e6) => !validEntity(e6)))) throw Error("Liste d’accès rapides invalide.");
      if (item.entities && (!Array.isArray(item.entities) || item.entities.some((e6) => !validEntity(e6)))) throw Error("Liste d’équipements invalide.");
      if (item.default_view !== void 0 && !["illustration", "2d", "3d"].includes(item.default_view)) throw Error("Vue initiale de pièce invalide.");
      if (item.scene) validateRoomScene(item.scene);
      if (item.scene_url && (typeof item.scene_url !== "string" || !/^\/local\//.test(item.scene_url) || item.scene_url.includes(".."))) throw Error("La scène doit être locale.");
      if (item.scene_entities && (typeof item.scene_entities !== "object" || Array.isArray(item.scene_entities) || Object.keys(item.scene_entities).length > 30 || Object.entries(item.scene_entities).some(([k2, v3]) => !/^[-a-z0-9_]{1,40}$/.test(k2) || !validEntity(v3)))) throw Error("Associations de la scène invalides.");
      if (item.shutter_offset !== void 0 && (!Number.isFinite(item.shutter_offset) || Math.abs(item.shutter_offset) > 40)) throw Error("Décalage de volet invalide.");
      if (item.point && (!Array.isArray(item.point) || item.point.length !== 2 || !item.point.every(Number.isFinite))) throw Error("Position de repère invalide.");
    }
  }
  if (result.notification_scope && !["plan", "home"].includes(result.notification_scope)) throw Error("Périmètre de signalements invalide.");
  for (const key of ["notification_excluded_entities", "notification_opening_entities"]) if (result[key] && (!Array.isArray(result[key]) || result[key].some((e6) => !validEntity(e6)))) throw Error("Liste de signalements invalide.");
  if (result.notification_excluded_areas && (!Array.isArray(result.notification_excluded_areas) || result.notification_excluded_areas.some((e6) => typeof e6 !== "string"))) throw Error("Zones exclues invalides.");
  if (result.levels !== void 0) {
    if (!Array.isArray(result.levels) || result.levels.length > 10) throw Error("Liste des niveaux invalide.");
    const ids = /* @__PURE__ */ new Set(["primary"]);
    result.levels = result.levels.map((level) => {
      if (!level || typeof level.id !== "string" || !level.id || ids.has(level.id) || Object.keys(level).some((k2) => !["id", ...LEVEL_FIELDS].includes(k2))) throw Error("Configuration de niveau invalide ou dupliquée.");
      ids.add(level.id);
      const checked = validateConfig(level);
      return Object.fromEntries(["id", ...LEVEL_FIELDS].filter((k2) => checked[k2] !== void 0).map((k2) => [k2, checked[k2]]));
    });
  }
  if (result.start_room !== void 0 && (typeof result.start_room !== "string" || !result.start_room)) throw Error("Pièce initiale invalide.");
  if (result.room_only !== void 0 && typeof result.room_only !== "boolean") throw Error("Vue dédiée invalide.");
  if (result.media_options !== void 0) {
    if (!Array.isArray(result.media_options) || result.media_options.length > 30) throw Error("Options multimédia invalides.");
    for (const p4 of result.media_options) if (!validEntity(p4.entity) || !p4.entity.startsWith("media_player.") || ["state_entity", "command_entity"].some((k2) => p4[k2] && (!validEntity(p4[k2]) || !p4[k2].startsWith("media_player."))) || p4.aliases && (!Array.isArray(p4.aliases) || p4.aliases.some((id) => !validEntity(id) || !id.startsWith("media_player."))) || p4.off_service && p4.off_service !== "samsungtv_smart.set_art_mode") throw Error("Commande multimédia invalide.");
  }
  return result;
}
function sanitizeArtwork(markup) {
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup || ""}</svg>`, "image/svg+xml");
  if (doc.querySelector("parsererror")) throw Error("Tracé du plan invalide.");
  const tags = /* @__PURE__ */ new Set(["svg", "g", "path", "rect", "line", "polyline", "polygon", "circle", "ellipse"]);
  const attrs = /* @__PURE__ */ new Set(["class", "d", "x", "y", "x1", "x2", "y1", "y2", "width", "height", "rx", "ry", "cx", "cy", "r", "points", "transform"]);
  for (const el of [...doc.documentElement.querySelectorAll("*")]) {
    if (!tags.has(el.localName)) {
      el.remove();
      continue;
    }
    for (const a3 of [...el.attributes]) if (!attrs.has(a3.name)) el.removeAttribute(a3.name);
  }
  return doc.documentElement.innerHTML;
}
function safeImage(url) {
  return typeof url === "string" && (/^\/local\//.test(url) || /^data:image\/(jpeg|png|webp);base64,/.test(url)) ? url : "";
}
function validateModel(model) {
  if (!model || !Array.isArray(model.rooms) || model.rooms.length > 200) throw Error("Pièces du plan invalides.");
  if (!Array.isArray(model.bounds) || model.bounds.length !== 4 || !model.bounds.every(Number.isFinite) || model.bounds[2] <= 0 || model.bounds[3] <= 0) throw Error("Dimensions du plan invalides.");
  const seen = /* @__PURE__ */ new Set();
  for (const r6 of model.rooms) {
    if (!r6.id || seen.has(r6.id)) throw Error("Identifiant de pièce absent ou dupliqué.");
    seen.add(r6.id);
  }
  return { ...copy2(model), artwork: sanitizeArtwork(model.artwork) };
}
var HomePlanCard = class extends i4 {
  static properties = { hass: {}, editMode: { type: Boolean }, _config: { state: true }, _model: { state: true }, _registry: { state: true }, _registryError: { state: true }, _selected: { state: true }, _quick: { state: true }, _view: { state: true }, _mode: { state: true }, _error: { state: true }, _feedback: { state: true }, _busy: { state: true }, _photoMode: { state: true }, _photos: { state: true }, _showAlerts: { state: true }, _noticeFilter: { state: true }, _compactNotice: { state: true }, _noticeFloor: { state: true }, _noticeRoom: { state: true }, _noticeEquipmentKey: { state: true }, _floorCovers: { state: true }, _floorLights: { state: true }, _floorClimate: { state: true }, _heatPending: { state: true }, _heatBatchChoice: { state: true }, _floorGroup: { state: true }, _equipmentTab: { state: true }, _editSelection: { state: true }, _zoom: { state: true }, _pan: { state: true }, _roomPanel: { state: true }, _roomView: { state: true }, _roomScene: { state: true }, _sceneError: { state: true }, _activeHotspot: { state: true }, _previewRoom: { state: true } };
  static styles = [r(home_plan_card_default), r(home_plan_compact_room_default), r(home_plan_compact_motors_default), r(home_plan_compact_scene_default), r(home_plan_compact_extras_default), r(home_plan_preference_drawer_default), r(home_plan_program_default), i`
    :host{--ha-card-border-width:0} .hpf-home{max-width:none;border-radius:var(--ha-card-border-radius,24px);box-shadow:none;background:var(--ha-card-background,var(--card-background-color,#fff));--hp-paper:var(--ha-card-background,var(--card-background-color,#fff));--hp-ink:var(--primary-text-color);--hp-secondary:var(--secondary-text-color)}
    ha-icon{--mdc-icon-size:18px;width:18px;height:18px;display:inline-flex;flex-shrink:0}button{cursor:pointer}button:focus-visible{outline:2px solid var(--hp-blue);outline-offset:2px}
    .hpf-home-mark ha-icon{--mdc-icon-size:22px;width:22px;height:22px}.hpf-glance ha-icon{--mdc-icon-size:15px;width:15px;height:15px}.hpf-modebar ha-icon{--mdc-icon-size:19px;width:19px;height:19px}.hpf-cover-actions ha-icon,.hpf-aperture ha-icon{--mdc-icon-size:14px;width:14px;height:14px}
    .hpf-sheet{position:absolute;inset:auto 0 0;border:0;border-top:1px solid var(--hp-line);border-radius:23px 23px 0 0;max-height:95%;overflow-y:auto;margin-top:8px;width:auto}.hpf-sheet-head h3{font-size:19px}.hpf-sheet[hidden]{display:none}
    .hpf-sheet-head{margin-bottom:10px}.hpf-close ha-icon{--mdc-icon-size:20px}.hpf-state{font-size:12px;color:var(--hp-secondary);padding:5px 16px 12px}.hpf-state.is-error{color:var(--error-color,#b3261e)}
    .hpf-cover-caption{flex-wrap:wrap;gap:6px}.hpf-cover-caption span{flex:1;min-width:110px}.hpf-cover-caption output{font-size:12px}.hpf-cover input{min-height:44px;margin:2px 0}.hpf-cover-actions button{min-height:44px}.hpf-room-tile ha-icon{display:block;margin-bottom:8px;--mdc-icon-size:20px}
    .hpf-more{display:flex;width:100%;gap:8px;align-items:center;justify-content:space-between;min-height:44px;text-align:left;border:0;border-bottom:1px solid var(--hp-line);padding:9px 0;background:transparent;font-size:12px}.hpf-more span:last-child{margin-left:auto;text-align:right;color:var(--hp-secondary)}
    .hpf-map .hpf-room-marker{position:absolute;z-index:3;transform:translate(-50%,-50%);display:grid;place-items:center;width:44px;height:44px;border:0;background:transparent;border-radius:10px}.hpf-room-marker ha-icon{background:var(--hp-paper);border-radius:5px;padding:2px;box-sizing:content-box;color:var(--hp-secondary)}.hpf-room-marker.is-alert ha-icon{color:var(--error-color,#b3261e);background:var(--hp-alert-bg)}
    .hpf-room-name .hpf-problem{color:var(--error-color,#b3261e)}.hpf-empty{padding:16px}.hpf-photo-caption ha-icon{width:14px;height:14px;--mdc-icon-size:14px}.hpf-device-grid{grid-template-columns:repeat(auto-fit,minmax(125px,1fr))}.hpf-device ha-icon{width:22px;height:22px;--mdc-icon-size:22px}.hpf-opening strong{white-space:nowrap}.hpf-cover-state{color:var(--hp-blue)}.hpf-footer .hpf-footer-copy{line-height:1.4}.hpf-danger{color:var(--error-color,#b3261e)}
    .hpf-home button[data-preferences]{display:inline-grid;place-items:center;box-sizing:border-box;flex:0 0 38px;width:38px;height:38px;min-height:38px;padding:0;margin-inline-start:4px;border-radius:50%;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 16%,transparent);color:inherit;background:color-mix(in srgb,currentColor 7%,transparent);cursor:pointer}
    .hpf-home button[data-preferences]:focus-visible{outline:2px solid currentColor;outline-offset:2px}
    .hpf-home button[data-preferences] ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  `];
  _preferenceStore = new PreferenceStore(this);
  _preferencesButton(room) {
    return this.editMode ? A : b2`<button data-preferences type="button" aria-label="Préférences d’affichage"
      aria-haspopup="dialog" title="Préférences d’affichage" @click=${() => this._openPreferences(room)}>${icon5("mdi:cog-outline")}</button>`;
  }
  async _openPreferences(room) {
    if (this._prefs || this.editMode) return;
    const draft = this._prefs = new PreferenceDraft(this, room);
    this.requestUpdate();
    await this.updateComplete;
    if (!this.isConnected || this._prefs !== draft) return;
    const dialog = this.renderRoot.querySelector("dialog.hp-pref");
    if (dialog && !dialog.open) dialog.showModal();
  }
  _finishPreferences(message) {
    this.renderRoot?.querySelector("dialog.hp-pref[open]")?.close();
    this._prefs = null;
    this.requestUpdate();
    if (message && !this._busy.size) {
      clearTimeout(this._feedbackTimer);
      this._feedback = message;
      this._feedbackTimer = setTimeout(() => {
        this._feedback = "";
      }, 4200);
    }
  }
  _timelineMode(room, id, marker) {
    return modeFor(this._config, room, id, marker, this._preferenceStore.data);
  }
  constructor() {
    super();
    this._instance = ++cardInstance;
    this._roomPanel = "";
    this._config = { rooms: [], apertures: [], markers: [] };
    this._view = "plan";
    this._mode = "";
    this._selected = null;
    this._quick = null;
    this._showAlerts = false;
    this._error = "";
    this._feedback = "";
    this._busy = /* @__PURE__ */ new Set();
    this._heatPending = /* @__PURE__ */ new Map();
    this._heatTimers = /* @__PURE__ */ new Map();
    this._photoMode = /* @__PURE__ */ new Set();
    this._photos = {};
    this._epoch = 0;
    this._unsubs = [];
    this._pulseTimers = /* @__PURE__ */ new Set();
    this._observed = /* @__PURE__ */ new Set();
    this._registry = { entities: {}, devices: {}, areas: {}, floors: {} };
    this._zoom = 1;
    this._pan = [0, 0];
    this._roomView = "2d";
    this._sceneCache = /* @__PURE__ */ new Map();
    this._sceneEpoch = 0;
  }
  static getConfigElement() {
    return document.createElement("home-plan-card-editor");
  }
  static getStubConfig() {
    return { name: "Maison", floor: "Rez-de-chaussée", rooms: [], apertures: [], markers: [] };
  }
  setConfig(config) {
    this._rootConfig = validateConfig(config);
    if (!planLevels(this._rootConfig).some((l4) => l4.id === this._level)) this._level = "primary";
    this._activateLevel();
  }
  _switchLevel(id) {
    if (id === this._level) return;
    this._level = id;
    this._photos = {};
    this._photoMode = /* @__PURE__ */ new Set();
    this._editSelection = null;
    this._floorGroup = "current";
    this._activateLevel();
  }
  _activateLevel() {
    if (this._prefs) this._finishPreferences();
    this._compactNotice = null;
    this._cancelScene();
    this._zoom = 1;
    this._pan = [0, 0];
    this._gesture = null;
    this._resetHeatPending();
    this._commandEpoch = (this._commandEpoch || 0) + 1;
    clearTimeout(this._feedbackTimer);
    this._pulseTimers.forEach(clearTimeout);
    this._pulseTimers.clear();
    this._busy = /* @__PURE__ */ new Set();
    this._feedback = "";
    this._config = levelConfig(this._rootConfig, this._level);
    this._selected = null;
    this._previewRoom = null;
    this._quick = null;
    this._showAlerts = false;
    this._floorCovers = false;
    this._floorLights = false;
    this._floorClimate = false;
    this._equipmentTab = false;
    this._drag = null;
    this._error = "";
    this._noticeCache = null;
    this._roomEntityCache = /* @__PURE__ */ new Map();
    if (this._config.model || this._loadedSource !== this._config.model_url) this._model = null;
    this.requestUpdate();
    this._loadModel();
  }
  _levelSelector() {
    return planLevels(this._rootConfig || this._config).length > 1 ? b2`<div class="hpf-levels" role="group" aria-label="Niveau affiché">${planLevels(this._rootConfig).map((l4) => b2`<button data-level=${l4.id} aria-pressed=${this._level === l4.id} @click=${() => this._switchLevel(l4.id)}>${l4.name}</button>`)}</div>` : A;
  }
  getCardSize() {
    return 10;
  }
  getGridOptions() {
    return { columns: 12, rows: "auto", min_columns: 6 };
  }
  connectedCallback() {
    super.connectedCallback();
    this._preferenceStore.connect();
    this._epoch++;
    this._loadModel();
    this._startRegistry();
  }
  disconnectedCallback() {
    this._preferenceStore.disconnect();
    if (this._prefs) this._finishPreferences();
    this._cancelScene();
    this._gesture = null;
    this._resetHeatPending();
    this._drag = null;
    this._epoch++;
    this._modelRequest?.abort();
    this._modelRequest = null;
    this._modelLoading = false;
    this._registryLoading = false;
    this._unsubs.splice(0).forEach((fn) => fn());
    clearTimeout(this._feedbackTimer);
    this._pulseTimers.forEach(clearTimeout);
    this._pulseTimers.clear();
    this._busy = /* @__PURE__ */ new Set();
    super.disconnectedCallback();
  }
  willUpdate() {
    this._preferenceStore.sync();
    if (this._prefs && (this.editMode || !this._isRoomWorkspace() || this._prefs.hours && !this._prefs.hours.active)) this._finishPreferences();
  }
  updated(changed) {
    if (changed.has("hass")) {
      this._reconcileHeatPending();
      this.toggleAttribute("dark", !!this.hass?.themes?.darkMode);
      if (!this._registryLoaded && !this._registryLoading) this._startRegistry();
    }
  }
  shouldUpdate(changed) {
    if (changed.size === 1 && changed.has("hass")) {
      const old = changed.get("hass");
      if (old && old.user?.id === this.hass?.user?.id && old.user?.is_admin === this.hass?.user?.is_admin && old.config === this.hass?.config && old.entities === this.hass?.entities && old.devices === this.hass?.devices && old.themes === this.hass?.themes && old.locale === this.hass?.locale && [...this._observed].every((id) => old.states?.[id] === this.hass?.states?.[id])) return false;
    }
    return true;
  }
  _startRoom() {
    if (!this._config.start_room) return;
    const r6 = this._rooms().find((r7) => r7.id === this._config.start_room);
    if (!r6) return;
    this._selected = r6.id;
    this._roomView = r6.default_view || (r6.scene_url || r6.scene ? "3d" : r6.compact_controls ? "illustration" : "3d");
    this._loadScene(r6);
  }
  async _loadModel() {
    if (!this.isConnected) return;
    if (this._model && this._config.model_url && this._loadedSource === this._config.model_url && !this._config.model) {
      if (!this._selected) this._startRoom();
      return;
    }
    this._modelRequest?.abort();
    const abort = new AbortController();
    this._modelRequest = abort;
    const epoch = this._epoch;
    try {
      let model = this._config.model;
      if (!model && this._config.model_url) {
        const u5 = new URL(this._config.model_url, location.origin);
        if (u5.origin !== location.origin || !u5.pathname.startsWith("/local/")) throw Error("Le plan doit être un fichier local Home Assistant.");
        const response = await fetch(u5, { signal: abort.signal });
        if (!response.ok) throw Error(`Chargement du plan : HTTP ${response.status}`);
        const text3 = await response.text();
        if (text3.length > 3e6) throw Error("Plan trop volumineux.");
        model = JSON.parse(text3);
      }
      if (!model) model = { bounds: [0, 0, 100, 100], rooms: [], artwork: "" };
      const prepared = validateModel(model);
      if (abort.signal.aborted || epoch !== this._epoch || !this.isConnected) return;
      this._model = prepared;
      this._startRoom();
      this._loadedSource = this._config.model_url;
      this._error = "";
      this.dispatchEvent(new CustomEvent("plan-model-loaded", { detail: { model: prepared }, bubbles: true, composed: true }));
    } catch (e6) {
      if (e6.name !== "AbortError" && epoch === this._epoch && this.isConnected) this._error = e6.message;
    }
  }
  async _startRegistry() {
    if (!this.isConnected || !this.hass?.callWS || this._registryLoading) return;
    this._registryLoading = true;
    const epoch = this._epoch;
    try {
      if (!this._unsubs.length && this.hass.connection?.subscribeEvents) {
        for (const type of ["entity_registry_updated", "device_registry_updated", "area_registry_updated", "floor_registry_updated"]) {
          const fn = await this.hass.connection.subscribeEvents(() => {
            this._registryLoaded = false;
            this._registryDirty = true;
            this._startRegistry();
          }, type);
          if (epoch !== this._epoch || !this.isConnected) {
            fn();
            return;
          }
          this._unsubs.push(fn);
        }
      }
      this._registryDirty = false;
      const [entities, devices, areas, floors] = await Promise.all(["entity", "device", "area", "floor"].map((k2) => this.hass.callWS({ type: `config/${k2}_registry/list` })));
      if (epoch !== this._epoch || !this.isConnected) return;
      this._registry = { entities: Object.fromEntries(entities.map((e6) => [e6.entity_id, e6])), devices: Object.fromEntries(devices.map((d3) => [d3.id || d3.device_id, d3])), areas: Object.fromEntries(areas.map((a3) => [a3.area_id, a3])), floors: Object.fromEntries(floors.map((f4) => [f4.floor_id, f4])) };
      this._registryLoaded = true;
      this._registryError = "";
    } catch {
      if (epoch === this._epoch) {
        this._registryLoaded = true;
        this._registryError = "Associations automatiques indisponibles · équipements configurés conservés";
      }
    } finally {
      if (epoch === this._epoch) {
        this._registryLoading = false;
        if (this._registryDirty) this._startRegistry();
      }
    }
  }
  _state(id) {
    if (id) this._observed.add(id);
    return this.hass?.states?.[id];
  }
  set editorConfig(value) {
    if (value !== this._editorConfig) {
      this._editorConfig = value;
      this.setConfig(value);
    }
  }
  _entityIcon(id, override) {
    return b2`<ha-state-icon .hass=${this.hass} .stateObj=${this._state(id)} .icon=${override || this._registry.entities[id]?.icon || void 0} aria-hidden="true"></ha-state-icon>`;
  }
  _name(id) {
    const name = this._state(id)?.attributes?.friendly_name || id;
    if (!id?.startsWith("vacuum.") || typeof name !== "string") return name;
    const words = name.trim().split(/\s+/);
    const half = words.length / 2;
    if (half < 2 || !Number.isInteger(half)) return name;
    const device = words.slice(0, half).join(" ");
    return device === words.slice(half).join(" ") ? device : name;
  }
  _media(id) {
    return mediaPresentation(id, (e6) => this._state(e6), this._config.media_options);
  }
  _format(id) {
    if (mediaPolicy(id, this._config.media_options).entity) return this._media(id).label;
    const rest = this._config.notification_rules.find((r6) => r6.idle_label && (r6.entity === id || r6.aliases?.includes(id)) && r6.unless && conditionMatches(r6.unless, (e6) => this._state(e6)) === true);
    if (rest) return rest.idle_label;
    const s6 = this._state(id);
    if (!s6) return "Entité introuvable";
    if (s6.state === "unavailable") return "Indisponible";
    if (s6.state === "unknown") return "Inconnu";
    if (this.hass?.formatEntityState) return this.hass.formatEntityState(s6);
    return s6.state + (s6.attributes?.unit_of_measurement ? " " + s6.attributes.unit_of_measurement : "");
  }
  _rooms() {
    return this._baseRooms().map((r6) => displayRoom(this._config, r6, this._preferenceStore.data));
  }
  _baseRooms() {
    const overrides = new Map(this._config.rooms.map((r6) => [r6.id, r6]));
    return (this._model?.rooms || []).map((r6) => ({ ...r6, ...overrides.get(r6.id) }));
  }
  _apertures() {
    const overrides = new Map(this._config.apertures.map((a3) => [a3.id, a3]));
    return (this._model?.apertures || []).map((a3) => ({ ...a3, ...overrides.get(a3.id) }));
  }
  _markers() {
    const overrides = new Map(this._config.markers.map((a3) => [a3.id, a3]));
    const base = (this._model?.markers || []).map((a3) => ({ ...a3, ...overrides.get(a3.id) }));
    const ids = new Set(base.map((m3) => m3.id));
    return [...base, ...this._config.markers.filter((m3) => !ids.has(m3.id))];
  }
  _lightMarkers = /* @__PURE__ */ new Map();
  _lightMarkerLabel(id) {
    const marker = this._lightMarkers.get(id);
    return [marker?.name || this._name(id), this._format(id), marker?.status].filter(Boolean).join(", ");
  }
  _prepareLightMarkers() {
    this._lightMarkers.clear();
    for (const marker of this._markers()) {
      if (!marker.entity?.startsWith("light.") || !(marker.status_entity || marker.hide_when_unavailable)) continue;
      const light = this._state(marker.entity);
      const status = marker.status_entity ? this._state(marker.status_entity) : null;
      const available2 = known3(light) && (!marker.status_entity || known3(status));
      this._lightMarkers.set(marker.entity, {
        name: marker.name || this._name(marker.entity),
        icon: ICON[marker.icon] || marker.icon,
        status: available2 && status ? this._format(marker.status_entity) : "",
        hidden: !this.editMode && marker.hide_when_unavailable && !available2
      });
    }
  }
  _entities(r6) {
    if (this._roomEntityCache?.has(r6.id)) return this._roomEntityCache.get(r6.id);
    const explicit = [...r6.entities || [], ...r6.favorite_entities || [], ...r6.climate_entities || [], r6.temperature_entity, r6.presence_entity, r6.light_entity, r6.light_group, r6.cover_group, r6.opening_group, ...Object.values(r6.scene_entities || {}), ...this._apertures().filter((a3) => a3.room === r6.id).flatMap((a3) => [a3.cover_entity, a3.opening_entity, a3.command_entity]), ...this._markers().filter((a3) => a3.room === r6.id).map((a3) => a3.entity)];
    const reg = this._registry.entities, devices = this._registry.devices;
    if (r6.auto_area && r6.area_id) for (const e6 of Object.values(reg)) {
      if (e6.disabled_by || e6.hidden_by || e6.entity_category || r6.excluded_entities?.includes(e6.entity_id)) continue;
      const area = e6.area_id || devices[e6.device_id]?.area_id;
      if (area !== r6.area_id) continue;
      const d3 = e6.entity_id.split(".")[0];
      if (["light", "cover", "fan", "climate", "vacuum", "media_player", "sensor", "binary_sensor", "switch", "select", "number", "button", "scene", "humidifier", "water_heater", "lock"].includes(d3)) explicit.push(e6.entity_id);
    }
    const ids = [...new Set(explicit.filter(validEntity).map((id) => mediaPolicy(id, this._config.media_options).entity || id))].filter((id) => !r6.excluded_entities?.includes(id) && !this._lightMarkers.get(id)?.hidden);
    ids.forEach((id) => this._observed.add(id));
    this._roomEntityCache?.set(r6.id, ids);
    return ids;
  }
  _leaves(ids, domain, excluded = []) {
    const result = /* @__PURE__ */ new Set(), seen = /* @__PURE__ */ new Set();
    const visit = (id) => {
      if (seen.has(id) || excluded.includes(id) || !id.startsWith(domain + ".")) return;
      seen.add(id);
      const members = this._state(id)?.attributes?.entity_id;
      if (Array.isArray(members) && members.length) members.forEach(visit);
      else result.add(id);
    };
    ids.forEach(visit);
    return [...result];
  }
  _lights(r6) {
    return this._leaves(r6.light_group ? [r6.light_group] : this._entities(r6), "light", r6.excluded_entities).filter((id) => {
      if (this._lightMarkers.get(id)?.hidden) return false;
      if (r6.entities?.includes(id) || this._markers().some((m3) => m3.entity === id && m3.room === r6.id)) return true;
      const e6 = this._registry.entities[id], area = e6?.area_id || this._registry.devices[e6?.device_id]?.area_id;
      return !r6.area_id || !area || area === r6.area_id;
    });
  }
  _covers(r6) {
    return this._leaves(this._entities(r6), "cover", r6.excluded_entities);
  }
  _openings(r6) {
    const contacts = [
      ...this._apertures().filter((a3) => a3.room === r6.id && a3.opening_entity).map((a3) => a3.opening_entity),
      ...Object.values(r6.scene_entities || {}).filter((id) => id.startsWith("binary_sensor.") && OPEN_CLASSES.has(this._state(id)?.attributes?.device_class))
    ];
    const group = r6.opening_group;
    if (group && (!r6.compact_controls || !contacts.length || this._state(group)?.attributes?.entity_id?.length)) contacts.unshift(group);
    return this._leaves(contacts, "binary_sensor", r6.excluded_entities);
  }
  _roomGroupEntity(r6, kind) {
    const ids = kind === "lights" ? this._lights(r6) : kind === "covers" ? this._windowCovers([r6]) : this._openings(r6), domain = { lights: "light", covers: "cover", openings: "binary_sensor" }[kind], preferred = r6[{ lights: "light_group", covers: "cover_group", openings: "opening_group" }[kind]], candidates = [preferred, ...this._entities(r6).filter((id) => id.startsWith(domain + "."))].filter(Boolean);
    return candidates.find((id) => exactGroup(id, ids, (e6) => this._state(e6))) || (ids.length === 1 ? ids[0] : null);
  }
  _roomSummary(r6) {
    return b2`<div class="hpf-room-summary" role="group" aria-label="Synthèse de la pièce">${[["lights", "Lumières", "mdi:lightbulb-outline"], ["covers", "Volets", "mdi:blinds-horizontal"], ["openings", "Fenêtres", "mdi:window-closed-variant"]].map(([kind, label2, i7]) => {
      const ids = kind === "lights" ? this._lights(r6) : kind === "covers" ? this._windowCovers([r6]) : this._openings(r6);
      if (!ids.length) return A;
      if (kind === "openings" && ids.some((id) => this._state(id)?.attributes?.device_class === "door")) label2 = "Ouvertures";
      const entity = this._roomGroupEntity(r6, kind), v3 = roomGroupSummary(kind, ids, (e6) => this._state(e6), (id) => this._coverValue(id));
      return b2`<button class=${kind + (v3.active ? " is-active" : "") + (v3.unknown ? " has-unknown" : "")} data-room-summary=${kind} aria-label=${label2 + " : " + v3.text} title=${v3.text} @click=${() => {
        if (entity) this._more(entity);
        else {
          this._roomPanel = "commands";
          this._equipmentTab = false;
          this.updateComplete.then(() => this.renderRoot.querySelector('[data-room-group="' + kind + '"]')?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
        }
      }}>${icon5(i7)}<span><strong>${label2}</strong><small>${v3.text}</small></span></button>`;
    })}</div>`;
  }
  _climates(r6) {
    return [.../* @__PURE__ */ new Set([...r6.climate_entities || [], ...this._entities(r6).filter((id) => id.startsWith("climate."))])];
  }
  _climateRows(rooms) {
    const seen = /* @__PURE__ */ new Set();
    return rooms.flatMap((room) => this._climates(room).filter((id) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    }).map((id) => ({ id, room, info: climateInfo(this._state(id)) })));
  }
  _temperature(r6) {
    return r6.temperature_entity || this._climates(r6)[0];
  }
  _temperatureText(r6) {
    const id = this._temperature(r6), s6 = this._state(id);
    const attribute = r6.temperature_attribute || (id?.startsWith("climate.") ? "current_temperature" : null);
    if (!attribute || !known3(s6)) return this._format(id);
    const value = s6.attributes?.[attribute];
    return typeof value === "number" && Number.isFinite(value) ? new Intl.NumberFormat(this.hass?.locale?.language || "fr", { maximumFractionDigits: 1 }).format(value) + " " + (this.hass?.config?.unit_system?.temperature || "°C") : "Température inconnue";
  }
  _temperatureMapText(r6) {
    if (!this._model?.compact_temperatures) return this._temperatureText(r6);
    const s6 = this._state(this._temperature(r6)), attribute = r6.temperature_attribute || (this._temperature(r6)?.startsWith("climate.") ? "current_temperature" : null), raw = attribute ? s6?.attributes?.[attribute] : s6?.state, value = raw === null || raw === "" ? NaN : Number(raw);
    return known3(s6) && Number.isFinite(value) ? new Intl.NumberFormat(this.hass?.locale?.language || "fr", { maximumFractionDigits: 1 }).format(value) + "°" : "—";
  }
  _degree(value) {
    return typeof value === "number" && Number.isFinite(value) ? new Intl.NumberFormat(this.hass?.locale?.language || "fr", { maximumFractionDigits: 1 }).format(value) + "°" : "—";
  }
  _resetHeatPending() {
    this._heatTimers?.forEach(clearTimeout);
    this._heatTimers = /* @__PURE__ */ new Map();
    this._heatPending = /* @__PURE__ */ new Map();
  }
  _clearHeatPending(id) {
    clearTimeout(this._heatTimers.get(id));
    this._heatTimers.delete(id);
    if (this._heatPending.has(id)) {
      const next = new Map(this._heatPending);
      next.delete(id);
      this._heatPending = next;
    }
  }
  _reconcileHeatPending() {
    for (const [id, request] of this._heatPending || []) {
      const state = this.hass?.states?.[id], value = state?.attributes?.temperature;
      if (known3(state) && typeof value === "number" && Math.abs(value - request.target) < 1e-3) this._clearHeatPending(id);
    }
  }
  _expireHeatPending(id, request) {
    if (this._heatPending.get(id) !== request) return;
    this._heatTimers.delete(id);
    this._heatPending = new Map(this._heatPending).set(id, { ...request, status: "unconfirmed" });
  }
  async _changeClimate(id, direction) {
    if (this.editMode || this._busy.has(id)) return;
    const s6 = this._state(id), previous = this._heatPending.get(id), target = climateIncrement(s6, direction, previous?.status === "sent" ? previous.target : void 0);
    if (target === null) return;
    this._clearHeatPending(id);
    const request = { target, status: "sent" }, generation = this._commandEpoch;
    this._heatPending = new Map(this._heatPending).set(id, request);
    const sent = await this._send(id, "climate.set_temperature", { temperature: target });
    if (generation !== this._commandEpoch || !this.isConnected) return;
    if (!sent) {
      this._clearHeatPending(id);
      return;
    }
    this._reconcileHeatPending();
    if (this._heatPending.get(id) === request) this._heatTimers.set(id, setTimeout(() => this._expireHeatPending(id, request), 15e3));
  }
  async _climateMode(id, action, value) {
    const key = action === "set_preset_mode" ? "preset_mode" : "hvac_mode";
    if (!climateCommand(this._state(id), action, { [key]: value }) || this.editMode || this._busy.has(id)) return;
    this._clearHeatPending(id);
    return this._send(id, "climate." + action, { [key]: value });
  }
  _openFloorClimate(opener) {
    this._opener = opener;
    this._selected = null;
    this._quick = null;
    this._floorCovers = false;
    this._floorLights = false;
    this._showAlerts = false;
    this._floorClimate = true;
    this._heatBatchChoice = "";
    this._focusSheet();
  }
  _heatChoices(rows) {
    const available2 = rows.filter((r6) => r6.info.available && !this._busy.has(r6.id));
    if (!available2.length) return [];
    const presets = available2[0].info.presets.filter((p4) => available2.every((r6) => r6.info.presets.includes(p4))), modes2 = available2[0].info.modes.filter((m3) => available2.every((r6) => r6.info.modes.includes(m3)));
    return [...modes2.map((value) => ({ key: "mode:" + value, value, label: modeLabel(value), action: "set_hvac_mode" })), ...presets.map((value) => ({ key: "preset:" + value, value, label: presetLabel(value), action: "set_preset_mode" }))];
  }
  async _climateBatch(rows, choice) {
    if (this.editMode || !choice) return;
    const key = choice.action === "set_preset_mode" ? "preset_mode" : "hvac_mode", data = { [key]: choice.value }, ids = [...new Set(rows.map((r6) => r6.id))], allowed = ids.filter((id) => !this._busy.has(id) && climateCommand(this._state(id), choice.action, data)), generation = this._commandEpoch;
    if (!allowed.length) return;
    this._haptic("light");
    allowed.forEach((id) => this._clearHeatPending(id));
    const result = await Promise.all(allowed.map((id) => this._send(id, "climate." + choice.action, data, false)));
    if (generation !== this._commandEpoch || !this.isConnected) return;
    if (result.some((v3) => !v3)) this._haptic("failure");
    else if (allowed.length < ids.length) this._haptic("warning");
    this._feedback = `${result.filter(Boolean).length}/${ids.length} commande${ids.length > 1 ? "s" : ""} envoyée${ids.length > 1 ? "s" : ""} · ${choice.label}${allowed.length < ids.length ? " · zones indisponibles ignorées" : ""}${result.some((v3) => !v3) ? " · au moins un échec" : ""}`;
  }
  _climateMapReading(r6) {
    const infos = this._climates(r6).map((id) => climateInfo(this._state(id))), active = infos.some((i7) => i7.status === "heating"), conflict = infos.some((i7) => i7.status === "conflict"), targets = [...new Set(infos.map((i7) => i7.target).filter((t6) => t6 !== null))];
    return b2`<small class=${"hpf-temperature-reading " + (conflict ? "is-conflict" : active ? "is-heating" : "")}>${active || conflict ? icon5(conflict ? "mdi:alert-circle-outline" : "mdi:fire") : A}${this._temperatureMapText(r6)}</small>${this._mode === "temperature" && infos.length ? b2`<small class="hpf-heat-map-target" aria-label=${targets.length === 1 ? "Consigne " + this._degree(targets[0]) : "Plusieurs thermostats"}>${targets.length === 1 ? "→ " + this._degree(targets[0]) : targets.length > 1 ? "Consignes multiples" : "Consigne inconnue"}</small>` : A}`;
  }
  _thermostat(id, showName = true) {
    const s6 = this._state(id), info = climateInfo(s6), pending = this._heatPending.get(id), base = pending?.status === "sent" ? pending.target : info.target, disabled = this._busy.has(id) || !info.canSet;
    return b2`<article class=${"hpf-thermostat " + info.status} data-thermostat=${id}>
      <div class="hpf-thermostat-head"><span>${this._entityIcon(id, "mdi:thermostat")}<strong>${showName ? this._name(id) : "Thermostat"}</strong></span><button class="hpf-cover-info" aria-label=${"Détails du thermostat " + this._name(id)} @click=${() => this._more(id)}>${icon5("settings")}</button></div>
      <div class=${"hpf-heat-status " + info.status}>${icon5(info.status === "conflict" ? "mdi:alert-circle-outline" : info.status === "heating" ? "mdi:fire" : info.enabled ? "mdi:power" : "mdi:power-off")}${info.label}</div>
      <div class="hpf-heat-modes" style=${"--preset-count:" + Math.max(1, info.modes.length)} role="group" aria-label="Activation du chauffage">${info.modes.map((value) => b2`<button data-heat-mode=${value} aria-pressed=${s6?.state === value} ?disabled=${!info.available || this._busy.has(id)} @click=${() => this._climateMode(id, "set_hvac_mode", value)}>${modeLabel(value)}</button>`)}</div>
      <div class="hpf-thermostat-dial"><button data-heat-minus aria-label="Baisser la consigne" ?disabled=${disabled || base === null || base <= info.min} @click=${() => this._changeClimate(id, -1)}>${icon5("mdi:minus")}</button><div><span class="hpf-heat-setpoint-label">Consigne ${pending?.status === "sent" ? "demandée" : ""}</span><output data-setpoint>${this._degree(base)}</output></div><button data-heat-plus aria-label="Augmenter la consigne" ?disabled=${disabled || base === null || base >= info.max} @click=${() => this._changeClimate(id, 1)}>${icon5("mdi:plus")}</button></div>
      <div class="hpf-heat-measurement">Mesurée par le thermostat <strong>${this._degree(info.current)}</strong><span>Pas de ${this._degree(info.step)}</span></div>
      ${pending ? b2`<p class="hpf-heat-pending" role="status">${pending.status === "sent" ? "En attente du retour de l’équipement" : "Demande " + this._degree(pending.target) + " sans retour confirmé"}</p>` : A}
      ${info.status === "conflict" ? b2`<p class="hpf-heat-conflict">Mode Éteint, mais une activité est signalée par l’équipement.</p>` : A}
      ${info.presets.length ? b2`<details class="hpf-heat-profiles"><summary>Profils du thermostat${info.preset ? " · " + presetLabel(info.preset) : ""}</summary><div class="hpf-heat-presets" style=${"--preset-count:" + Math.max(1, Math.min(5, info.presets.length))} role="group" aria-label="Profil du thermostat">${info.presets.map((value) => b2`<button data-heat-preset=${value} aria-pressed=${info.preset === value} ?disabled=${!info.available || this._busy.has(id)} @click=${() => this._climateMode(id, "set_preset_mode", value)}>${presetLabel(value)}</button>`)}</div><p>L’activation dépend du mode Chauffage ou Éteint ci-dessus.</p></details>` : A}
      ${!info.canSet && info.available ? b2`<p class="hpf-sheet-sub">Réglage de température non disponible · modes de l’équipement conservés.</p>` : A}
    </article>`;
  }
  _climateRoomSheet(r6, close) {
    return b2`<section class="hpf-sheet hpf-climate-sheet" role="region" aria-label=${"Chauffage · " + r6.name} @keydown=${(e6) => {
      if (e6.key === "Escape") this._close();
    }}><div class="hpf-sheet-head"><div><h3>${r6.name}</h3><span class="hpf-sheet-sub">Chauffage</span></div>${close()}</div><button class="hpf-more" data-room-commands @click=${() => {
      this._roomPanel = "commands";
      this._equipmentTab = false;
    }}>${icon5("mdi:arrow-left")}Toutes les commandes de la pièce</button>${c4(this._climates(r6), (id) => id, (id) => this._thermostat(id, this._climates(r6).length > 1))}<button class="hpf-quick-room" @click=${() => this._openFloorClimate(this._opener)}>${icon5("mdi:thermostat")}Tous les chauffages du niveau${icon5("chevron-right")}</button><button class="hpf-more" data-climate-other @click=${() => this._equipmentTab = true}>Autres équipements de la pièce${icon5("chevron-right")}</button></section>`;
  }
  _climateFloorSheet(rooms, close) {
    const rows = this._climateRows(rooms), choices = this._heatChoices(rows), choice = choices.find((c6) => c6.key === this._heatBatchChoice), unavailable3 = rows.filter((r6) => !r6.info.available).length;
    return b2`<section class="hpf-sheet hpf-climate-sheet" role="region" aria-label="Chauffage du niveau" @keydown=${(e6) => {
      if (e6.key === "Escape") this._close();
    }}><div class="hpf-sheet-head"><div><h3>Chauffage</h3><span class="hpf-sheet-sub">${this._config.floor || this._model.floor} · ${rows.length} zones</span></div>${close()}</div><div class="hpf-heat-overview"><span>${rows.filter((r6) => r6.info.enabled === true).length} activé${rows.filter((r6) => r6.info.enabled === true).length > 1 ? "s" : ""}</span><span>${rows.filter((r6) => r6.info.status === "heating").length} en chauffe</span>${rows.some((r6) => r6.info.status === "conflict") ? b2`<span class="hpf-danger">${rows.filter((r6) => r6.info.status === "conflict").length} à vérifier</span>` : A}${unavailable3 ? b2`<span>${unavailable3} indisponible${unavailable3 > 1 ? "s" : ""}</span>` : A}</div><div class="hpf-heat-room-list">${rows.map(({ id, room, info }) => b2`<button data-climate-room=${room.id} class=${"hpf-heat-room " + info.status} @click=${(e6) => this._select(room, e6.currentTarget)}>${icon5("mdi:thermostat")}<span><strong>${room.name}</strong><small>${info.label}</small></span><span class="hpf-heat-room-values"><strong>${this._temperatureMapText(room)}</strong><small>→ ${this._degree(info.target)}</small></span>${icon5("chevron-right")}</button>`)}</div>${choices.length ? b2`<details class="hpf-heat-batch"><summary>Réglage pour tout le niveau</summary><label>Choisir une action<select data-climate-batch-choice .value=${this._heatBatchChoice || ""} @change=${(e6) => this._heatBatchChoice = e6.target.value}><option value="">Choisir…</option>${["set_hvac_mode", "set_preset_mode"].map((action) => b2`<optgroup label=${action === "set_hvac_mode" ? "Activation" : "Profils du thermostat"}>${choices.filter((c6) => c6.action === action).map((c6) => b2`<option value=${c6.key}>${c6.label}</option>`)}</optgroup>`)}</select></label><p>${rows.length - unavailable3} zone${rows.length - unavailable3 > 1 ? "s" : ""} disponible${rows.length - unavailable3 > 1 ? "s" : ""} · les consignes restent propres à chaque pièce.</p><button data-climate-batch-apply ?disabled=${!choice} @click=${() => this._climateBatch(rows, choice)}>Appliquer ${choice?.label || "le réglage"} au niveau</button></details>` : A}</section>`;
  }
  _notices(rooms = this._rooms()) {
    if (this._noticeCache) return this._noticeCache;
    this._noticeCache = buildNotices({ states: this.hass?.states, registry: this._registry, rooms: rooms.map((r6) => ({ ...r6, entity_ids: this._entities(r6) })), apertures: this._apertures(), rules: this._config.notification_rules, scope: this._config.notification_scope || "plan", excludedAreas: this._config.notification_excluded_areas, excludedEntities: this._config.notification_excluded_entities, openingEntities: this._config.notification_opening_entities, planFloor: this._config.floor || this._model?.floor, getState: (id) => this._state(id) });
    return this._noticeCache;
  }
  _roomNotices(r6, level) {
    return this._notices().filter((n7) => n7.location.room === r6.id && (!level || n7.level === level));
  }
  _problems(r6) {
    return this._roomNotices(r6, "priority").filter((n7) => n7.kind !== "opening").map((n7) => n7.entity);
  }
  _markerNotice(m3) {
    const device = this._registry.entities[m3.entity]?.device_id;
    return this._notices().find((n7) => ["priority", "battery", "maintenance"].includes(n7.level) && (n7.entities.includes(m3.entity) || device && n7.device_id === device));
  }
  _markerVisible(m3) {
    if (!m3.entity || !m3.point) return false;
    if (this.editMode) return true;
    if (m3.noticeGroup) return true;
    if (m3.notification_only) return false;
    const cls = this._state(m3.entity)?.attributes?.device_class;
    if (["smoke", "gas", "moisture", "carbon_monoxide"].includes(cls)) return !!this._markerNotice(m3);
    return !this._mode || this._mode === "openings" && !m3.entity.startsWith("light.") || this._mode === "lights" && m3.entity.startsWith("light.") || this._state(m3.entity)?.state === "on";
  }
  _markerMuted(m3) {
    if (this.editMode || !this._mode) return false;
    const ids = m3.noticeGroup?.entities || [m3.entity];
    return !ids.some((id) => this._mode === "lights" ? id.startsWith("light.") : this._mode === "covers" ? id.startsWith("cover.") : this._mode === "temperature" ? this._rooms().some((r6) => this._temperature(r6) === id) : this._mode === "openings" ? this._apertures().some((a3) => a3.opening_entity === id || a3.command_entity === id) : false);
  }
  _openNotices(level, opener, room = "") {
    this._noticeEquipmentKey = null;
    this._opener = opener;
    this._noticeFilter = level;
    this._noticeFloor = "";
    this._noticeRoom = room;
    this._showAlerts = true;
    this._floorCovers = false;
    this._floorLights = false;
    this._floorClimate = false;
    this._focusSheet();
  }
  _roomNoticeButtons(r6) {
    const list = this._roomNotices(r6);
    return list.length ? b2`<div class="hpf-room-notices">${NOTICE_LEVELS.map((level) => {
      const rows = list.filter((n7) => n7.level === level);
      return rows.length ? b2`<button class=${"hpf-notice-chip " + level} @click=${(e6) => this._openNotices(level, e6.currentTarget, r6.id)}>${icon5(level === "priority" ? "circle-alert" : level === "ready" ? "mdi:check-circle-outline" : level === "battery" ? "mdi:battery-alert-variant-outline" : level === "maintenance" ? "mdi:wrench-outline" : "mdi:information-outline")}${rows.length} ${{ priority: "priorité", ready: "à récupérer", battery: "pile faible", maintenance: "entretien", info: "en service" }[level]}${rows.length > 1 && level === "priority" ? "s" : ""}</button>` : A;
    })}</div>` : A;
  }
  _noticeGroups() {
    return groupEquipmentNotices(this._notices());
  }
  _groupForMarker(m3, groups = this._noticeGroups()) {
    const device = this._registry.entities[m3.entity]?.device_id;
    return groups.find((g2) => g2.entities.includes(m3.entity) || device && g2.device_id === device);
  }
  _equipmentRepresentative(group) {
    if (group.equipment_entity) return group.equipment_entity;
    const entries = Object.values(this._registry.entities).filter((e6) => group.device_id && e6.device_id === group.device_id && !e6.disabled_by && !e6.hidden_by);
    const priority = ["vacuum", "fan", "climate", "media_player", "light", "switch", "sensor", "binary_sensor"];
    return entries.sort((a3, b3) => priority.indexOf(a3.entity_id.split(".")[0]) - priority.indexOf(b3.entity_id.split(".")[0])).find((e6) => !["battery", "problem", "tamper", "safety"].includes(this._state(e6.entity_id)?.attributes?.device_class))?.entity_id || group.entity;
  }
  _equipmentNoticeIcon(group) {
    if (group.equipment_icon) return group.equipment_icon;
    const d3 = this._registry.devices[group.device_id], name = [d3?.name_by_user, d3?.name, group.label, this._name(group.equipment_entity || group.entity)].join(" ").toLowerCase();
    for (const [pattern, value] of [[/dishwasher|lave.?vaisselle/, "mdi:dishwasher"], [/four|oven/, "mdi:stove"], [/réfrig|refrig|fridge/, "mdi:fridge-outline"], [/sèche|seche|dryer/, "mdi:tumble-dryer"], [/laver|washing/, "mdi:washing-machine"], [/robot|vacuum/, "mdi:robot-vacuum"], [/purificat|dyson/, "mdi:air-purifier"]]) if (pattern.test(name)) return value;
    const id = this._equipmentRepresentative(group), domain = id.split(".")[0];
    return this._state(id)?.attributes?.icon || { media_player: "mdi:television", fan: "mdi:fan", light: "mdi:lightbulb-outline", climate: "mdi:thermostat", cover: "mdi:blinds-horizontal" }[domain] || "mdi:devices";
  }
  _mapMarkers(rooms) {
    const markers = this._markers(), groups = this._noticeGroups(), claimed = /* @__PURE__ */ new Set(), result = [];
    for (const m3 of markers) {
      if (this._lightMarkers.get(m3.entity)?.hidden) continue;
      const group = this._groupForMarker(m3, groups);
      if (group && !this.editMode && claimed.has(group.key)) continue;
      if (group) claimed.add(group.key);
      result.push({ ...m3, noticeGroup: group });
    }
    const perRoom = /* @__PURE__ */ new Map();
    for (const group of groups) {
      if (claimed.has(group.key)) continue;
      const r6 = rooms.find((r7) => r7.id === group.location.room);
      if (!r6) continue;
      const aperture = this._apertures().find((a3) => [a3.opening_entity, a3.cover_entity, a3.command_entity].filter(Boolean).some((id) => group.entities.includes(id) || group.device_id && this._registry.entities[id]?.device_id === group.device_id));
      if (aperture) {
        const seg = aperture.segment, point2 = aperture.control || [(seg[0] + seg[2]) / 2, (seg[1] + seg[3]) / 2], equipmentEntity = aperture.opening_entity || aperture.cover_entity || aperture.command_entity, dc = this._state(equipmentEntity)?.attributes?.device_class, window2 = dc === "window" || /fen[eê]tre|baie/i.test(aperture.name || "");
        result.push({ id: "notice-" + group.key, room: r6.id, entity: group.entity, name: group.label, point: point2, icon: group.equipment_icon || (window2 ? "mdi:window-closed-variant" : dc === "door" ? "mdi:door-closed" : this._equipmentNoticeIcon(group)), equipmentEntity, notification_only: true, generated: true, anchored: true, noticeGroup: group });
        continue;
      }
      const index = perRoom.get(r6.id) || 0;
      perRoom.set(r6.id, index + 1);
      const unit = this._model.bounds[2] / Math.max(Math.min((this.clientWidth || 350) - 24, 560), 250), point = group.level === "info" ? [(r6.label?.[0] || r6.x + r6.w / 2) + index * 32 * unit, (r6.label?.[1] || r6.y + r6.h / 2) + 28] : [r6.x + r6.w / 2 + (index % 2 ? 1 : -1) * 25 * unit, r6.y + 30 + Math.floor(index / 2) * 48 * unit];
      result.push({ id: "notice-" + group.key, room: r6.id, entity: group.entity, name: group.label, icon: this._equipmentNoticeIcon(group), equipmentEntity: this._equipmentRepresentative(group), point, notification_only: true, generated: true, noticeGroup: group });
    }
    return result;
  }
  _openEquipmentNotices(group, opener) {
    this._openNotices(group.level, opener, group.location.room);
    this._noticeEquipmentKey = group.key;
  }
  _noticeRow(n7) {
    return b2`<button data-notice=${n7.key} class=${"hpf-notice-row " + n7.level + (n7.critical ? " is-critical" : "")} @click=${() => this._more(n7.entity)}>${icon5(n7.icon)}<span><strong>${n7.label}</strong><span class="hpf-notice-reason">${n7.details.join(" · ")}</span><small>${n7.location.floor_name} · ${n7.location.room_name}</small></span>${icon5("chevron-right")}</button>`;
  }
  _noticeSheet(rooms, close) {
    if (this._noticeEquipmentKey) {
      const group = this._noticeGroups().find((g2) => g2.key === this._noticeEquipmentKey);
      return b2`<section class="hpf-sheet hpf-notice-sheet" role="region" aria-label="Signalements de l’appareil" @keydown=${(e6) => {
        if (e6.key === "Escape") this._close();
      }}><div class="hpf-sheet-head"><div><h3>${group?.label || "Équipement"}</h3><span class="hpf-sheet-sub">${group ? `${group.notices.length} signalement${group.notices.length > 1 ? "s" : ""} · ${group.location.room_name}` : "Plus aucun signalement en cours"}</span></div>${close()}</div><div class="hpf-notice-list">${group?.notices.map((n7) => this._noticeRow(n7))}</div><button class="hpf-quick-room" @click=${(e6) => this._openNotices("priority", e6.currentTarget)}>Tous les signalements${icon5("chevron-right")}</button></section>`;
    }
    const all = this._notices(rooms), floor = this._noticeFloor || "", room = this._noticeRoom || "", level = this._noticeFilter || "priority", scoped = all.filter((n7) => (!floor || n7.location.floor_id === floor) && (!room || n7.location.room === room)), shown = scoped.filter((n7) => n7.level === level);
    const floors = new Map(all.map((n7) => [n7.location.floor_id, n7.location.floor_name])), roomOptions = new Map(all.filter((n7) => !floor || n7.location.floor_id === floor).map((n7) => [n7.location.room, n7.location.room_name]));
    if (floor && !floors.has(floor)) floors.set(floor, this._registry.floors?.[floor]?.name || "Niveau sélectionné");
    if (room && !roomOptions.has(room)) roomOptions.set(room, rooms.find((r6) => r6.id === room)?.name || "Pièce sélectionnée");
    return b2`<section class="hpf-sheet hpf-notice-sheet" role="region" aria-label="Signalements" @keydown=${(e6) => {
      if (e6.key === "Escape") this._close();
    }}><div class="hpf-sheet-head"><h3>À suivre</h3>${close()}</div><div class="hpf-notice-tabs" role="group" aria-label="Niveau de signalement">${NOTICE_LEVELS.map((l4) => b2`<button data-notice-level=${l4} aria-pressed=${level === l4} @click=${() => this._noticeFilter = l4}>${{ priority: "Priorités", ready: "À récupérer", battery: "Piles", maintenance: "Entretien", info: "Infos" }[l4]}<span>${scoped.filter((n7) => n7.level === l4).length}</span></button>`)}</div><div class="hpf-notice-filters"><label>Niveau<select aria-label="Niveau de la maison" .value=${floor} @change=${(e6) => {
      this._noticeFloor = e6.target.value;
      this._noticeRoom = "";
    }}><option value="">Tous les niveaux</option>${[...floors].map(([id, name]) => b2`<option value=${id}>${name}</option>`)}</select></label><label>Pièce<select aria-label="Pièce des signalements" .value=${room} @change=${(e6) => this._noticeRoom = e6.target.value}><option value="">Toutes les pièces</option>${[...roomOptions].map(([id, name]) => b2`<option value=${id}>${name}</option>`)}</select></label></div><div class="hpf-notice-list">${shown.map((n7) => this._noticeRow(n7))}${!shown.length ? b2`<p class="hpf-empty">Aucun signalement en cours dans cette catégorie.</p>` : A}</div></section>`;
  }
  _matches(r6) {
    return !this._mode || this._mode === "lights" && this._lights(r6).length || this._mode === "covers" && this._covers(r6).length || this._mode === "temperature" && this._temperature(r6) || this._mode === "openings" && this._apertures().some((a3) => a3.room === r6.id && (a3.opening_entity || a3.command_entity));
  }
  _status(r6) {
    const p4 = this._problems(r6), o9 = this._openings(r6).filter((id) => this._state(id)?.state === "on"), temp = this._temperature(r6);
    if (p4.length) return `${p4.length} alerte${p4.length > 1 ? "s" : ""}`;
    if (o9.length) return `${o9.length} ouverture${o9.length > 1 ? "s" : ""}`;
    if (temp) return this._temperatureText(r6);
    const c6 = this._covers(r6);
    return c6.length === 1 ? this._coverLabel(c6[0]) : c6.length ? `${c6.length} volets` : this._entities(r6).length ? "Équipements de la pièce" : "Aucun équipement associé";
  }
  _photo(r6) {
    return safeImage(r6.illustration && !this._photoMode.has(r6.id) ? r6.illustration : r6.photos?.[this._photos[r6.id] || 0]);
  }
  _more(id) {
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
  }
  _select(r6, opener) {
    if (this.editMode || performance.now() < (this._suppressMapClick || 0)) return;
    this._roomPanel = "";
    this._activeHotspot = null;
    const hasScene = !!(r6.scene_url || r6.scene), hasImage = !!(safeImage(r6.illustration) || safeImage(r6.photos?.[0])), preferred = r6.default_view;
    this._roomView = preferred === "2d" ? "2d" : preferred === "illustration" ? hasImage ? "illustration" : "2d" : preferred === "3d" ? hasScene ? "3d" : "2d" : hasScene ? "3d" : hasImage ? "illustration" : "2d";
    this._loadScene(r6);
    this._opener = opener;
    this._selected = r6.id;
    this._quick = null;
    this._floorCovers = false;
    this._floorLights = false;
    this._floorClimate = false;
    this._equipmentTab = false;
    this._showAlerts = false;
    this._focusSheet();
  }
  _aperture(a3, opener) {
    if (this.editMode || performance.now() < (this._suppressMapClick || 0)) return;
    this._opener = opener;
    this._selected = a3.room;
    this._quick = a3.id;
    this._floorCovers = false;
    this._floorLights = false;
    this._floorClimate = false;
    this._showAlerts = false;
    this._focusSheet();
  }
  async _focusSheet() {
    await this.updateComplete;
    this.renderRoot.querySelector(".hpf-sheet [data-close]")?.focus({ preventScroll: true });
    if (this._isRoomWorkspace()) this.renderRoot.querySelector("[data-room-back]")?.focus({ preventScroll: true });
    else this.renderRoot.querySelector(".hpf-sheet")?.scrollIntoView({ behavior: "auto", block: "nearest" });
  }
  _close() {
    this._compactNotice = null;
    this._roomPanel = "commands";
    if (this._config.room_only) {
      this._quick = null;
      this._showAlerts = false;
      this._floorCovers = false;
      this._floorLights = false;
      this._floorClimate = false;
      this._equipmentTab = false;
      this._activeHotspot = null;
      return;
    }
    this._cancelScene();
    this._selected = null;
    this._previewRoom = null;
    this._quick = null;
    this._showAlerts = false;
    this._floorCovers = false;
    this._floorLights = false;
    this._floorClimate = false;
    this.updateComplete.then(() => this._opener?.isConnected && this._opener.focus({ preventScroll: true }));
  }
  _policy(entity) {
    return (this._config.cover_options || []).find((p4) => p4.entity === entity) || {};
  }
  _coverValue(entity) {
    const p4 = coverPosition(this._state(entity));
    return p4 === null ? null : this._policy(entity).invert_position ? 100 - p4 : p4;
  }
  _coverLabel(entity) {
    const s6 = this._state(entity), p4 = this._coverValue(entity);
    if (this._policy(entity).kind !== "screen") {
      if (!this._policy(entity).invert_position || !known3(s6) || p4 === null) return coverText(s6);
      return p4 === 0 ? "Fermé" : p4 === 100 ? "Ouvert" : `${p4} % ouvert`;
    }
    if (!known3(s6) || p4 === null) return !s6 ? "Entité introuvable" : s6.state === "unavailable" ? "Indisponible" : "Déploiement inconnu";
    return p4 === 0 ? "Rentré" : `${p4} % déployé`;
  }
  _shutters(ids) {
    return [...new Set(ids)].filter((id) => this._policy(id).kind !== "screen" && !["awning", "garage", "gate", "door"].includes(this._state(id)?.attributes?.device_class));
  }
  _windowCovers(rooms) {
    return this._shutters(rooms.flatMap((r6) => {
      if (!r6.cover_group) return this._covers(r6);
      const group = this._state(r6.cover_group);
      if (r6.compact_controls && !known3(group) && !group?.attributes?.entity_id?.length) {
        const assigned = [
          ...this._apertures().filter((a3) => a3.room === r6.id).map((a3) => a3.cover_entity),
          ...r6.entities || [],
          ...Object.values(r6.scene_entities || {})
        ].filter((id) => id?.startsWith("cover.") && id !== r6.cover_group);
        if (assigned.length) return this._leaves(assigned, "cover", r6.excluded_entities);
      }
      return this._leaves([r6.cover_group], "cover", r6.excluded_entities);
    }));
  }
  _coverGroups(rooms) {
    const groups = [{ id: "current", name: this._config.floor || this._model.floor || "Ce niveau", ids: this._windowCovers(rooms) }], currentFloors = new Set(rooms.map((r6) => this._registry.areas[r6.area_id]?.floor_id).filter(Boolean));
    const add = (g2) => {
      if (g2.ids.length && !groups.some((x2) => x2.ids.length === g2.ids.length && x2.ids.every((id) => g2.ids.includes(id)))) groups.push(g2);
    };
    for (const g2 of this._config.cover_groups || []) add({ ...g2, ids: this._shutters(this._leaves(g2.entities || [], "cover")) });
    for (const f4 of Object.values(this._registry.floors).sort((a3, b3) => (a3.level ?? 0) - (b3.level ?? 0))) {
      if (currentFloors.has(f4.floor_id)) continue;
      const areas = Object.values(this._registry.areas).filter((a3) => a3.floor_id === f4.floor_id), ids = this._shutters([...new Set(areas.flatMap((a3) => this._covers({ id: "area-" + a3.area_id, area_id: a3.area_id, auto_area: true, entities: [], excluded_entities: [] })))]);
      add({ id: "floor-" + f4.floor_id, name: f4.name, ids });
    }
    return groups;
  }
  _lightGroups(rooms) {
    const currentFloors = new Set(rooms.map((r6) => this._registry.areas[r6.area_id]?.floor_id).filter(Boolean));
    const groups = [{ id: "current", name: this._config.floor || this._model.floor || "Ce niveau", ids: [...new Set(rooms.flatMap((r6) => this._lights(r6)))] }];
    for (const f4 of Object.values(this._registry.floors).sort((a3, b3) => (a3.level ?? 0) - (b3.level ?? 0))) {
      if (currentFloors.has(f4.floor_id)) continue;
      const areas = Object.values(this._registry.areas).filter((a3) => a3.floor_id === f4.floor_id), ids = [...new Set(areas.flatMap((a3) => this._lights({ id: "area-" + a3.area_id, area_id: a3.area_id, auto_area: true, entities: [], excluded_entities: [] })))];
      if (ids.length) groups.push({ id: "floor-" + f4.floor_id, name: f4.name, ids });
    }
    return groups;
  }
  _haptic(type) {
    if (this.editMode || !this.isConnected) return;
    const event = new Event("haptic", { bubbles: true, composed: true });
    event.detail = type;
    this.dispatchEvent(event);
  }
  async _batch(ids, action, data = {}) {
    const feature = { open_cover: 1, close_cover: 2, stop_cover: 8, set_cover_position: 4, turn_on: 0, turn_off: 0 }[action], unique = [...new Set(ids)], available2 = unique.filter((id) => {
      const s6 = this._state(id);
      return s6 && s6.state !== "unavailable" && (!id.startsWith("light.") || known3(s6)) && !this._busy.has(id) && (!feature || s6.attributes.supported_features & feature);
    }), epoch = this._epoch, generation = this._commandEpoch;
    if (available2.length) this._haptic("light");
    const result = await Promise.all(available2.map((id) => this._send(id, id.split(".")[0] + "." + action, data, false)));
    if (epoch !== this._epoch || generation !== this._commandEpoch || !this.isConnected) return;
    if (result.some((v3) => !v3)) this._haptic("failure");
    else if (available2.length < unique.length) this._haptic("warning");
    this._feedback = `${result.filter(Boolean).length}/${unique.length} commande${unique.length > 1 ? "s" : ""} envoyée${unique.length > 1 ? "s" : ""}${unique.length > available2.length ? " · équipements indisponibles ou non compatibles ignorés" : ""}${result.some((v3) => !v3) ? " · au moins un échec" : ""}`;
  }
  async _send(entity, service, data = {}, haptic = true) {
    let [domain, action] = service.split(".");
    const state = this._state(domain === "media_player" ? mediaPolicy(entity, this._config.media_options).state_entity || entity : entity);
    if (!validEntity(entity) || !state || state.state === "unavailable") return false;
    if (domain === "script") {
      if (!["extend", "cancel"].includes(data.variables?.operation) || !this._config.markers.some((m3) => m3.schedule?.script_entity === entity && this._state(m3.entity) && !this._lightMarkers.get(m3.entity)?.hidden)) return false;
      data = { variables: { operation: data.variables.operation } };
    }
    const allowed = { script: ["turn_on"], light: ["turn_on", "turn_off"], cover: ["open_cover", "close_cover", "stop_cover", "set_cover_position"], switch: ["turn_on", "turn_off"], media_player: ["turn_on", "turn_off"], climate: ["set_temperature", "set_preset_mode", "set_hvac_mode"] };
    if (!allowed[domain]?.includes(action) || entity.split(".")[0] !== domain) throw Error("Commande non autorisée.");
    let media;
    if (domain === "media_player") {
      media = mediaCommand(entity, action, (e6) => this._state(e6), this._config.media_options);
      if (!media) return false;
      entity = media.entity;
    }
    if (domain === "light" && data.brightness_pct !== void 0) {
      if (!Number.isFinite(data.brightness_pct)) return false;
      data = { brightness_pct: Math.max(1, Math.min(100, Math.round(data.brightness_pct))) };
    }
    if (domain === "climate") {
      const checked = climateCommand(state, action, data);
      if (!checked) return false;
      data = checked;
    }
    if (domain === "cover") {
      const policy = this._policy(entity), limit = policy.max_position || 100;
      if (action === "open_cover" && (limit < 100 || policy.invert_position)) {
        action = "set_cover_position";
        data = { position: limit };
      }
      if (action === "close_cover" && policy.invert_position) {
        action = "set_cover_position";
        data = { position: 0 };
      }
      if (action === "set_cover_position") {
        const p4 = Number(data.position);
        if (!Number.isFinite(p4)) return false;
        const logical = Math.max(0, Math.min(limit, p4));
        data = { ...data, position: policy.invert_position ? 100 - logical : logical };
      }
      const bit = { open_cover: 1, close_cover: 2, stop_cover: 8, set_cover_position: 4 }[action];
      if (!(state.attributes.supported_features & bit)) return false;
    }
    if (this._busy.has(entity) || this.editMode) return false;
    if (haptic) this._haptic("light");
    const epoch = this._epoch, generation = this._commandEpoch;
    this._busy = /* @__PURE__ */ new Set([...this._busy, entity]);
    this._feedback = "Envoi de la commande…";
    clearTimeout(this._feedbackTimer);
    try {
      await this.hass.callService(media?.domain || domain, media?.action || action, media?.data || data, media?.nativeTarget === false ? void 0 : { entity_id: entity });
      if (epoch === this._epoch && generation === this._commandEpoch && this.isConnected) this._feedback = domain === "switch" ? "Impulsion envoyée · état physique non suivi" : "Commande envoyée · état affiché selon le retour de l’équipement";
      return true;
    } catch (e6) {
      if (epoch === this._epoch && generation === this._commandEpoch && this.isConnected) {
        if (haptic) this._haptic("failure");
        this._feedback = "Échec de la commande : " + (e6.message || String(e6));
      }
      return false;
    } finally {
      if (epoch === this._epoch && generation === this._commandEpoch && this.isConnected) {
        if (domain === "switch") {
          const timer2 = setTimeout(() => {
            this._pulseTimers.delete(timer2);
            if (epoch === this._epoch && generation === this._commandEpoch && this.isConnected) this._busy = new Set([...this._busy].filter((id) => id !== entity));
          }, 2e3);
          this._pulseTimers.add(timer2);
        } else this._busy = new Set([...this._busy].filter((id) => id !== entity));
        this._feedbackTimer = setTimeout(() => {
          this._feedback = "";
        }, 7e3);
      }
    }
  }
  _cover(entity, name) {
    const s6 = this._state(entity), p4 = this._coverValue(entity), f4 = s6?.attributes?.supported_features || 0, policy = this._policy(entity), screen = policy.kind === "screen", max = policy.max_position || 100, disabled = !s6 || s6.state === "unavailable" || this._busy.has(entity);
    return b2`<div class="hpf-cover" data-entity=${entity}><div class="hpf-cover-caption">${this._entityIcon(entity, screen ? "mdi:projector-screen-outline" : void 0)}<span>${name || this._name(entity)}</span><output>${this._coverLabel(entity)}</output><button class="hpf-cover-info" aria-label=${"Détails de " + this._name(entity)} @click=${() => this._more(entity)}>${icon5("settings")}</button></div><div class="hpf-position-control"><span class=${"hpf-cover-preview " + (screen ? "is-screen" : "")} style=${`--closed:${p4 === null ? 50 : 100 - p4}%`} aria-hidden="true"></span><div><input aria-label=${(screen ? "Déploiement de " : "Fermeture de ") + (name || this._name(entity))} type="range" min="0" max=${screen ? max : 100} aria-valuetext=${this._coverLabel(entity)} .value=${String(p4 === null ? 50 : screen ? p4 : 100 - p4)} ?disabled=${disabled || p4 === null || !(f4 & 4)} @change=${(e6) => this._send(entity, "cover.set_cover_position", { position: screen ? Number(e6.target.value) : 100 - Number(e6.target.value) })}><div class="hpf-range-labels"><span>${screen ? "Rentré" : "Ouvert"}</span><span>${screen ? `Course limitée à ${max} %` : "Fermé"}</span></div></div></div><div class="hpf-cover-actions"><button ?disabled=${disabled || !(f4 & (max < 100 || policy.invert_position ? 4 : 1))} @click=${() => this._send(entity, "cover.open_cover")}>${icon5(screen ? "chevron-down" : "chevron-up")}${screen ? "Déployer" : "Ouvrir"}</button><button ?disabled=${disabled || !(f4 & 8)} @click=${() => this._send(entity, "cover.stop_cover")}>${icon5("square")}Arrêter</button><button ?disabled=${disabled || !(f4 & (policy.invert_position ? 4 : 2))} @click=${() => this._send(entity, "cover.close_cover")}>${icon5(screen ? "chevron-up" : "chevron-down")}${screen ? "Rentrer" : "Fermer"}</button></div>${this._coverPresets([entity])}</div>`;
  }
  async _groupAction(ids, entity, action, data = {}) {
    if (entity && this._busy.has(entity)) return;
    const feature = { open_cover: 1, close_cover: 2, stop_cover: 8, set_cover_position: 4 }[action], native = entity && known3(this._state(entity)) && exactGroup(entity, ids, (e6) => this._state(e6)) && ids.every((id) => !this._policy(id).invert_position && !this._policy(id).max_position && !this._busy.has(id)) && (!feature || this._state(entity).attributes.supported_features & feature);
    if (native) {
      const sent = await this._send(entity, entity.split(".")[0] + "." + action, data);
      if (sent) this._feedback = "Commande envoyée au groupe · état à confirmer";
      return;
    }
    return this._batch(ids, action, data);
  }
  _coverPresets(ids, entity = null) {
    if (!ids.length) return A;
    const screen = ids.length === 1 && this._policy(ids[0]).kind === "screen", max = screen ? this._policy(ids[0]).max_position || 100 : 100, enabled = ids.some((id) => known3(this._state(id)) && this._state(id).attributes.supported_features & 4 && !this._busy.has(id)) && (!entity || !this._busy.has(entity));
    return b2`<div class="hpf-cover-presets" role="group" aria-label=${screen ? "Déploiement rapide" : "Ouverture rapide"}><span>${screen ? "Déployer à" : "Ouvrir à"}</span>${[25, 50, 75].filter((p4) => p4 <= max).map((p4) => b2`<button data-cover-preset=${p4} aria-label=${(screen ? "Déployer à " : "Ouvrir à ") + p4 + " %"} aria-pressed=${ids.every((id) => this._coverValue(id) !== null && Math.abs(this._coverValue(id) - p4) < 1)} ?disabled=${!enabled} @click=${() => this._groupAction(ids, entity, "set_cover_position", { position: p4 })}>${p4} %</button>`)}</div>`;
  }
  _groupControls(ids, label2, domain = "cover", entity = null) {
    if (ids.length < 2 && !entity) return A;
    if (!ids.length) return A;
    const actions2 = domain === "light" ? [["turn_on", "Tout allumer", "lightbulb"], ["turn_off", "Tout éteindre", "lightbulb"]] : [["open_cover", "Tout ouvrir", "chevron-up"], ["stop_cover", "Tout arrêter", "square"], ["close_cover", "Tout fermer", "chevron-down"]];
    return b2`<div class="hpf-group" data-group=${domain} data-room-group=${domain === "light" ? "lights" : "covers"}><div class="hpf-group-caption"><strong>${label2}</strong><span>${ids.length} ${domain === "light" ? "lumières" : "volets"}</span>${entity ? b2`<button class="hpf-group-info" data-group-info=${domain} aria-label=${"Détails du groupe " + label2} @click=${() => this._more(entity)}>${icon5("settings")}</button>` : A}</div><div class=${"hpf-group-actions " + (domain === "light" ? "two" : "")}>${actions2.map(([action, label3, i7]) => b2`<button ?disabled=${entity && this._busy.has(entity) || ids.every((id) => {
      const s6 = this._state(id);
      return !known3(s6) || this._busy.has(id);
    })} @click=${() => this._groupAction(ids, entity, action)}>${icon5(i7)}${label3}</button>`)}</div>${domain === "cover" ? this._coverPresets(ids, entity) : A}</div>`;
  }
  _opening(entity, name) {
    const s6 = this._state(entity);
    return b2`<div class=${"hpf-opening " + (s6?.state === "on" ? "is-open" : "")}>${this._entityIcon(entity)}<span>${name || this._name(entity)}</span><strong>${known3(s6) ? s6.state === "on" ? "Ouverte" : "Fermée" : s6?.state === "unavailable" ? "Indisponible" : "État inconnu"}</strong></div>`;
  }
  _light(id) {
    const state = this._state(id);
    const marker = this._lightMarkers.get(id);
    const name = marker?.name || this._name(id);
    return b2`<div class="hpf-light-control">
      <button class=${"hpf-device " + (state?.state === "on" ? "is-lit" : "")} data-light=${id}
        ?disabled=${!known3(state) || this._busy.has(id)} aria-pressed=${state?.state === "on"}
        @click=${() => this._send(id, state.state === "on" ? "light.turn_off" : "light.turn_on")}>
        ${this._entityIcon(id, marker?.icon)}
        <span><strong>${name}</strong><small>${this._format(id)}</small>
          ${marker?.status ? b2`<small class="hpf-light-status">${marker.status}</small>` : A}
        </span>
      </button>
      <button class="hpf-light-info hpf-cover-info" data-light-info=${id}
        aria-label=${"Détails de " + name} @click=${() => this._more(id)}>${icon5("settings")}</button>
    </div>`;
  }
  _mediaControl(id) {
    const v3 = this._media(id), action = v3.active ? "turn_off" : "turn_on", command2 = mediaCommand(id, action, (e6) => this._state(e6), this._config.media_options);
    return b2`<div class="hpf-media-control" data-media=${id}>${this._entityIcon(id)}<span><strong>${this._name(id)}</strong><small>${v3.label}</small></span><button data-media-power=${id} ?disabled=${!command2 || this._busy.has(command2.entity)} @click=${() => this._send(id, "media_player." + action)} aria-label=${(v3.active ? v3.policy.off_service ? "Passer en mode Art : " : "Éteindre : " : "Allumer : ") + this._name(id)}>${icon5("mdi:power")}${v3.active ? v3.policy.off_service ? "Mode Art" : "Éteindre" : "Allumer"}</button><button class="hpf-cover-info" aria-label=${"Détails de " + this._name(id)} @click=${() => this._more(v3.policy.command_entity || id)}>${icon5("settings")}</button></div>`;
  }
  _equipment(id) {
    if (id.startsWith("media_player.")) return this._mediaControl(id);
    const marker = this._lightMarkers.get(id);
    if (marker?.hidden) return A;
    return b2`<button class="hpf-more" data-equipment=${id} @click=${() => this._more(id)}>
      ${this._entityIcon(id, marker?.icon)}<span>${marker?.name || this._name(id)}</span>
      <span>${this._format(id)}${marker?.status ? b2`<br>${marker.status}` : A}</span>
    </button>`;
  }
  _equipmentGroups(r6) {
    const groups = /* @__PURE__ */ new Map();
    for (const id of this._entities(r6)) {
      const e6 = this._registry.entities[id], d3 = this._registry.devices[e6?.device_id], key = d3?.id || d3?.device_id || (id.startsWith("light.") || id.startsWith("scene.") ? id.split(".")[0] : id), name = d3?.name_by_user || d3?.name || (key === "light" ? "Éclairages" : key === "scene" ? "Scènes" : this._name(id));
      if (!groups.has(key)) groups.set(key, { key, name, ids: [] });
      groups.get(key).ids.push(id);
    }
    return b2`<div class="hpf-equipment-groups">${[...groups.values()].sort((a3, b3) => a3.name.localeCompare(b3.name)).map((g2) => b2`<details class="hpf-equipment-group"><summary>${this._entityIcon(g2.ids[0])}<span><strong>${g2.name}</strong><small>${g2.ids.length} information${g2.ids.length > 1 ? "s" : ""}</small></span>${icon5("chevron-down")}</summary>${g2.ids.map((id) => this._equipment(id))}</details>`)}</div>`;
  }
  _sheet(rooms) {
    const r6 = rooms.find((r7) => r7.id === this._selected), a3 = this._apertures().find((a4) => a4.id === this._quick);
    const close = () => b2`<button class="hpf-close" data-close aria-label="Revenir au plan" @click=${this._close}>${icon5("x")}</button>`;
    if (this._floorClimate) return this._climateFloorSheet(rooms, close);
    if (this._floorCovers || this._floorLights) {
      const lights2 = this._floorLights, groups = lights2 ? this._lightGroups(rooms) : this._coverGroups(rooms), group = groups.find((g2) => g2.id === this._floorGroup) || groups[0], ids = group.ids;
      return b2`<section class="hpf-sheet" role="region" aria-label=${lights2 ? "Lumières du niveau" : "Volets du niveau"} @keydown=${(e6) => {
        if (e6.key === "Escape") this._close();
      }}><div class="hpf-sheet-head"><div><h3>${lights2 ? "Lumières" : "Volets"}</h3><span class="hpf-sheet-sub">${ids.length} ${lights2 ? "lumières" : "volets"}</span></div>${close()}</div>${groups.length > 1 ? b2`<label class="hpf-level-picker">Niveau<select aria-label=${lights2 ? "Niveau des lumières" : "Niveau des volets"} .value=${group.id} @change=${(e6) => this._floorGroup = e6.target.value}>${groups.map((g2) => b2`<option value=${g2.id}>${g2.name}</option>`)}</select></label>` : A}${this._groupControls(ids, group.name, lights2 ? "light" : "cover")}${lights2 ? b2`<div class="hpf-device-grid">${c4(ids, (id) => id, (id) => this._light(id))}</div>` : ids.map((id) => this._cover(id))}${!ids.length ? b2`<p class="hpf-empty">Aucun équipement associé à ce niveau.</p>` : A}</section>`;
    }
    if (this._showAlerts) return this._noticeSheet(rooms, close);
    if (!r6) return A;
    if (!a3 && (this._roomPanel === "climate" || this._mode === "temperature" && this._roomPanel !== "commands") && this._climates(r6).length && !this._equipmentTab) return this._climateRoomSheet(r6, close);
    const covered = a3?.cover_entity ? [a3.cover_entity] : this._covers(r6), opening = a3?.opening_entity ? [a3.opening_entity] : this._openings(r6), lights = this._lights(r6), photo = this._photo(r6), shutters = this._windowCovers([r6]);
    const favorite = r6.favorite_entities || this._entities(r6).filter((id) => ["fan", "vacuum", "media_player"].includes(id.split(".")[0])).slice(0, 3);
    return b2`<section class="hpf-sheet" role="region" aria-label=${a3?.name || r6.name} @keydown=${(e6) => {
      if (e6.key === "Escape") this._close();
    }}><div class="hpf-sheet-head"><div><h3>${a3?.name || r6.name}</h3><span class="hpf-sheet-sub">${a3 ? r6.name : this._temperature(r6) ? this._temperatureText(r6) : this._config.floor || this._model?.floor || ""}</span></div>${close()}</div>
      ${!a3 ? this._roomNoticeButtons(r6) : A}
      ${!a3 ? b2`<div class="hpf-sheet-tabs" role="group" aria-label="Vue de la pièce"><button aria-pressed=${!this._equipmentTab} @click=${() => {
      this._roomPanel = "commands";
      this._equipmentTab = false;
    }}>Commandes</button><button aria-pressed=${!!this._equipmentTab} @click=${() => this._equipmentTab = true}>Équipements</button></div>` : A}
      ${!a3 && this._equipmentTab ? this._equipmentGroups(r6) : b2`
        ${!a3 && photo && !this._isRoomWorkspace() ? b2`<div class="hpf-room-photo"><img src=${photo} alt=${(r6.illustration && !this._photoMode.has(r6.id) ? "Illustration de " : "Photo de ") + r6.name}>${r6.illustration ? b2`<button class="hpf-photo-style" @click=${() => {
      const set = new Set(this._photoMode);
      set.has(r6.id) ? set.delete(r6.id) : set.add(r6.id);
      this._photoMode = set;
    }}>${this._photoMode.has(r6.id) ? "Voir l’illustration" : "Voir la photo"}</button>` : A}${r6.photos?.length > 1 && this._photoMode.has(r6.id) ? b2`<button class="hpf-photo-next" @click=${() => this._photos = { ...this._photos, [r6.id]: ((this._photos[r6.id] || 0) + 1) % r6.photos.length }}>${(this._photos[r6.id] || 0) + 1} / ${r6.photos.length}</button>` : A}</div>` : A}
        ${!a3 && this._climates(r6).length ? b2`<button class="hpf-climate-shortcut" data-room-climate @click=${() => {
      this._roomPanel = "climate";
      this._equipmentTab = false;
    }}>${icon5("mdi:thermostat")}<span>Chauffage<strong>${this._climates(r6).map((id) => {
      const i7 = climateInfo(this._state(id));
      return i7.target === null ? i7.label : this._degree(i7.target) + " · " + i7.label;
    }).join(" · ")}</strong></span>${icon5("chevron-right")}</button>` : A}
        ${!a3 ? this._groupControls(lights, "Éclairages", "light", this._roomGroupEntity(r6, "lights")) : A}
        ${!a3 && lights.length ? b2`<div class="hpf-device-grid">${c4(lights, (id) => id, (id) => this._light(id))}</div>` : A}
        ${!a3 ? this._groupControls(shutters, "Volets de la pièce", "cover", this._roomGroupEntity(r6, "covers")) : A}
        ${c4(covered, (id) => id, (id) => this._cover(id))}${opening.map((id) => this._opening(id))}
        ${a3?.command_entity ? b2`<div class="hpf-cover"><div class="hpf-cover-caption">${this._entityIcon(a3.command_entity)}<span>Porte motorisée</span></div><p class="hpf-sheet-sub">État physique non suivi · commande par impulsion</p><button class="hpf-device" data-command=${a3.command_entity} ?disabled=${!this._state(a3.command_entity) || this._state(a3.command_entity)?.state === "unavailable" || this._busy.has(a3.command_entity)} @click=${() => this._send(a3.command_entity, "switch.turn_on")}>${icon5("door-open")}Actionner la porte</button><button class="hpf-more" @click=${() => this._more(a3.command_entity)}>${icon5("settings")}Détails de l’équipement${icon5("chevron-right")}</button></div>` : A}
        ${!a3 ? b2`<div class="hpf-favorites">${favorite.map((id) => this._equipment(id))}</div>` : b2`<button class="hpf-quick-room" @click=${(e6) => this._select(r6, e6.currentTarget)}>${icon5(r6.icon)}Voir la pièce${icon5("chevron-right")}</button>`}
      `}
      ${!this._entities(r6).length ? b2`<p class="hpf-empty">Aucun équipement associé. Ajoutez-les dans l’éditeur de la carte.</p>` : A}
    </section>`;
  }
  _isRoomWorkspace() {
    return !!this._selected && !this._quick && !this._showAlerts && !this._floorCovers && !this._floorLights && !this._floorClimate;
  }
  _cancelScene() {
    this._sceneEpoch++;
    this._sceneRequest?.abort();
    this._sceneRequest = null;
    this._roomScene = null;
    this._sceneError = "";
    this._activeHotspot = null;
  }
  async _loadScene(r6) {
    this._cancelScene();
    if (r6.scene) {
      this._roomScene = validateRoomScene(r6.scene);
      return;
    }
    if (!r6.scene_url) return;
    const epoch = this._sceneEpoch, abort = new AbortController();
    this._sceneRequest = abort;
    try {
      const u5 = new URL(r6.scene_url, location.origin);
      if (u5.origin !== location.origin || !u5.pathname.startsWith("/local/")) throw Error("La scène doit être locale.");
      let scene = this._sceneCache.get(u5.href);
      if (!scene) {
        const response = await fetch(u5, { signal: abort.signal });
        if (!response.ok) throw Error(`Vue meublée : HTTP ${response.status}`);
        const text3 = await response.text();
        if (text3.length > 1e6) throw Error("Scène trop volumineuse.");
        scene = validateRoomScene(JSON.parse(text3));
        if (abort.signal.aborted || epoch !== this._sceneEpoch || !this.isConnected) return;
        if (this._sceneCache.size >= 8) this._sceneCache.delete(this._sceneCache.keys().next().value);
        this._sceneCache.set(u5.href, scene);
      }
      if (!abort.signal.aborted && epoch === this._sceneEpoch && this.isConnected) this._roomScene = scene;
    } catch (e6) {
      if (e6.name !== "AbortError" && epoch === this._sceneEpoch && this.isConnected) this._sceneError = e6.message;
    }
  }
  _sceneEnvironment(r6) {
    return { sun: this._state(r6.scene_sun_entity || "sun.sun") };
  }
  _sceneSignals(r6) {
    return Object.fromEntries(Object.entries(r6.scene_entities || {}).map(([key, id]) => {
      if (id.startsWith("media_player.")) {
        const v3 = this._media(id);
        return [key, v3.art ? { ...v3.state, state: "off" } : v3.state];
      }
      return [key, this._state(id)];
    }));
  }
  _sceneControl(r6, renderCover = (id) => this._cover(id)) {
    const key = this._activeHotspot, id = r6.scene_entities?.[key];
    if (!key) return A;
    if (!id) return b2`<section class="hpf-scene-control"><strong>${this._roomScene?.hotspots.find((h5) => h5.key === key)?.label || "Composant"}</strong><p>Associer un équipement dans Modifier la carte → Pièce 2D / 3D.</p></section>`;
    if (this._lightMarkers.get(id)?.hidden) return A;
    const s6 = this._state(id), domain = id.split(".")[0], label2 = this._roomScene?.hotspots.find((h5) => h5.key === key)?.label || this._name(id);
    return b2`<section class="hpf-scene-control" aria-label=${label2} data-focused-equipment=${key}><div class="hpf-scene-control-title"><strong>${label2}</strong><button aria-label="Fermer la commande sélectionnée" @click=${() => this._activeHotspot = null}>${icon5("x")}</button></div>
      ${domain === "light" ? b2`${this._light(id)}${known3(s6) && s6.attributes?.supported_color_modes?.some((m3) => !["onoff", "unknown"].includes(m3)) ? b2`<label class="hpf-brightness">Luminosité<output>${s6.state === "on" && Number.isFinite(s6.attributes.brightness) ? Math.round(s6.attributes.brightness / 255 * 100) + " %" : "Éteint"}</output><input type="range" min="1" max="100" .value=${String(Math.round((s6.attributes.brightness || 128) / 255 * 100))} aria-label=${"Luminosité " + label2} ?disabled=${this._busy.has(id)} @change=${(e6) => this._send(id, "light.turn_on", { brightness_pct: Number(e6.target.value) })}></label>` : A}<button class="hpf-more" @click=${() => this._more(id)}>${icon5("settings")}Couleurs et détails${icon5("chevron-right")}</button>` : domain === "cover" ? renderCover(id) : domain === "climate" ? this._thermostat(id) : domain === "binary_sensor" ? this._opening(id) : domain === "device_tracker" ? b2`<p class="hpf-sheet-sub">${known3(s6) ? s6.state === "home" ? "Équipement détecté sur le réseau" : "Équipement non détecté sur le réseau" : "Détection réseau indisponible"}</p>${this._equipment(id)}` : domain === "media_player" ? this._mediaControl(id) : this._equipment(id)}
    </section>`;
  }
  _roomPlan(r6, mode = "inline") {
    const crop = "room-crop-" + this._instance + "-" + mode, margin = 10, box = [r6.x - margin, r6.y - margin, r6.w + margin * 2, r6.h + margin * 2];
    return b2`<div class="hpf-room-flat"><svg viewBox=${box.join(" ")} role="img" aria-label=${"Plan de " + r6.name}>${w`<defs><clipPath id=${crop}><path d=${r6.path}/></clipPath></defs><path class="hpf-room-floor" d=${r6.path}/><g clip-path=${"url(#" + crop + ")"}>${o6(this._model.artwork)}</g><path class="hpf-room-outline" d=${r6.path}/>`}</svg><span>${r6.name} · vue du plan</span></div>`;
  }
  _sceneEquipment(r6) {
    const category = (id) => ({ light: 0, media_player: 1, device_tracker: 1, cover: 2, binary_sensor: 2 })[id?.split(".")[0]] ?? 3;
    const items = this._roomScene.hotspots.filter((h5) => r6.scene_entities?.[h5.key] && !this._lightMarkers.get(r6.scene_entities[h5.key])?.hidden).sort((a3, b3) => category(r6.scene_entities[a3.key]) - category(r6.scene_entities[b3.key]) || (a3.label || this._name(r6.scene_entities[a3.key])).localeCompare(b3.label || this._name(r6.scene_entities[b3.key]), "fr"));
    return b2`<div class="hpf-scene-equipment" role="group" aria-label="Équipements représentés">${items.map((h5) => b2`<button data-scene-equipment=${h5.key} aria-pressed=${this._activeHotspot === h5.key} @click=${() => this._activeHotspot = h5.key}>${icon5(h5.icon)}<span>${h5.label || this._name(r6.scene_entities[h5.key])}</span></button>`)}</div>`;
  }
  _cyclePreview(rooms, delta) {
    const candidates = rooms.filter((r6) => this._photo(r6));
    if (!candidates.length) return;
    const current = candidates.findIndex((r6) => r6.id === (this._previewRoom || this._model.preview?.room));
    this._previewRoom = candidates[((current < 0 ? 0 : current) + delta + candidates.length) % candidates.length].id;
  }
  _roomWorkspace(rooms) {
    const r6 = rooms.find((r7) => r7.id === this._selected);
    if (!r6) return A;
    const hasScene = !!(r6.scene_url || r6.scene), view2 = this._roomView, photo = safeImage(r6.photos?.[this._photos[r6.id] || 0]), illustration = safeImage(r6.illustration) || photo, tabs = [...illustration ? [["illustration", "Illustration"]] : [], ["2d", "2D"], ...hasScene ? [["3d", "3D"]] : [], ...photo ? [["photos", "Photos"]] : []];
    if (r6.compact_controls) return compactRoom(this, r6, { illustration, photo });
    return b2`<ha-card><section class="hpf-home hpf-room-workspace" aria-label=${"Explorer " + r6.name} @keydown=${(e6) => {
      if (e6.key === "Escape") this._close();
    }}><header class="hpf-explorer-head">${this._config.room_only ? A : b2`<button data-room-back @click=${this._close} aria-label="Revenir au plan">${icon5("mdi:arrow-left")}</button>`}<div><span class="hpf-explorer-level">${this._config.floor || this._model.floor}</span><h2>${r6.name}</h2></div><span class="hpf-explorer-temp">${this._temperature(r6) ? this._temperatureText(r6) : ""}</span>${this._roomSummary(r6)}${this._preferencesButton(r6)}</header>
      <div class="hpf-explorer-layout"><div class="hpf-room-visual"><div class="hpf-visual-tabs" role="group" aria-label="Vue de la pièce">${tabs.map(([mode, label2]) => b2`<button aria-pressed=${view2 === mode} data-room-view=${mode} @click=${() => this._roomView = mode}>${mode === "3d" ? icon5("mdi:cube-outline") : A}${label2}</button>`)}</div>
        ${["3d", "2d"].includes(view2) && this._roomScene ? b2`<home-plan-room-scene .scene=${this._roomScene} .signals=${this._sceneSignals(r6)} .environment=${this._sceneEnvironment(r6)} .mode=${view2} .activeKey=${this._activeHotspot} @room-equipment-selected=${(e6) => {
      this._activeHotspot = e6.detail.key;
    }}></home-plan-room-scene>` : view2 === "3d" ? b2`<div class="hpf-room-flat" role="status">${this._sceneError || "Préparation de la pièce…"}${this._sceneError ? b2`<button @click=${() => this._roomView = "2d"}>Afficher le plan 2D</button>` : A}</div>` : view2 === "2d" ? this._roomPlan(r6) : b2`<div class="hpf-explorer-photo"><img src=${view2 === "photos" ? photo : illustration} alt=${(view2 === "photos" ? "Photo de " : "Illustration de ") + r6.name}>${view2 === "photos" && r6.photos?.length > 1 ? b2`<div class="hpf-gallery-controls"><button aria-label="Photo précédente" @click=${() => this._photos = { ...this._photos, [r6.id]: ((this._photos[r6.id] || 0) + r6.photos.length - 1) % r6.photos.length }}>‹</button><span>${(this._photos[r6.id] || 0) + 1} / ${r6.photos.length}</span><button aria-label="Photo suivante" @click=${() => this._photos = { ...this._photos, [r6.id]: ((this._photos[r6.id] || 0) + 1) % r6.photos.length }}>›</button></div>` : A}</div>`}
        <div class="hpf-scene-caption">${hasScene ? "Toucher un objet pour le sélectionner et afficher ses commandes." : "La pièce et ses commandes, réunies dans une seule vue."}</div>
        ${hasScene && this._roomScene ? this._sceneEquipment(r6) : A}
      </div><div class="hpf-room-commands">${this._sceneControl(r6)}${this._sheet(rooms)}</div></div>
      ${this._feedback ? b2`<div class="hpf-state" role="status" aria-live="polite">${this._feedback}</div>` : A}${this._error ? b2`<div class="hpf-state is-error" role="alert">${this._error}</div>` : A}
    </section></ha-card>`;
  }
  _planZoom(delta) {
    this._zoom = Math.max(1, Math.min(3, Math.round((this._zoom + delta) * 10) / 10));
    this._pan = this._clampPan(this._pan);
  }
  _clampPan(p4) {
    const box = this.renderRoot.querySelector(".hpf-viewport")?.getBoundingClientRect();
    if (!box) return [0, 0];
    return p4.map((v3, i7) => Math.max(-[box.width, box.height][i7] * (this._zoom - 1) / 2, Math.min([box.width, box.height][i7] * (this._zoom - 1) / 2, v3)));
  }
  _planKey(e6) {
    if (e6.target.matches("input,select,textarea")) return;
    if (["+", "=", "-", "0"].includes(e6.key)) {
      e6.preventDefault();
      e6.key === "0" ? (this._zoom = 1, this._pan = [0, 0]) : this._planZoom(e6.key === "-" ? -0.3 : 0.3);
    }
  }
  _planDown(e6) {
    if (this.editMode || e6.button > 0 || e6.target.closest(".hpf-plan-camera,.hpf-photo-shortcut,input,select") || e6.target.closest(".hpf-aperture,.hpf-room-marker") && this._zoom === 1) return;
    this._gesture = { id: e6.pointerId, x: e6.clientX, y: e6.clientY, pan: [...this._pan], time: performance.now(), moved: false, el: e6.currentTarget };
  }
  _planMove(e6) {
    const g2 = this._gesture;
    if (!g2 || g2.id !== e6.pointerId) return;
    const dx = e6.clientX - g2.x, dy = e6.clientY - g2.y;
    if (Math.hypot(dx, dy) < 9) return;
    g2.moved = true;
    if (this._zoom > 1) {
      if (!g2.el.hasPointerCapture(e6.pointerId)) g2.el.setPointerCapture(e6.pointerId);
      this._pan = this._clampPan([g2.pan[0] + dx, g2.pan[1] + dy]);
    } else if (Math.abs(dx) > Math.abs(dy) * 1.4 && Math.abs(dx) > 14) {
      if (!g2.el.hasPointerCapture(e6.pointerId)) g2.el.setPointerCapture(e6.pointerId);
    }
  }
  _planUp(e6, cancel = false) {
    const g2 = this._gesture;
    if (!g2 || g2.id !== e6.pointerId) return;
    this._gesture = null;
    if (g2.el.hasPointerCapture(e6.pointerId)) g2.el.releasePointerCapture(e6.pointerId);
    if (!g2.moved) return;
    this._suppressMapClick = performance.now() + 350;
    if (cancel || this._zoom > 1) return;
    const dx = e6.clientX - g2.x, dy = e6.clientY - g2.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && performance.now() - g2.time < 900) {
      const levels2 = planLevels(this._rootConfig), i7 = levels2.findIndex((l4) => l4.id === this._level), next = levels2[i7 + (dx < 0 ? 1 : -1)];
      if (next) this._switchLevel(next.id);
    }
  }
  _markerTap(m3) {
    if (this.editMode || performance.now() < (this._suppressMapClick || 0)) return;
    const s6 = this._state(m3.entity);
    if (m3.entity?.startsWith("light.") && known3(s6)) this._send(m3.entity, s6.state === "on" ? "light.turn_off" : "light.turn_on");
    else this._more(m3.entity);
  }
  _editPick(kind, item) {
    this._editSelection = kind + ":" + item.id;
    this.dispatchEvent(new CustomEvent("plan-item-selected", { detail: { kind, id: item.id, room: item.room }, bubbles: true, composed: true }));
  }
  _dragStart(e6, kind, item) {
    if (!this.editMode || e6.button > 0) return;
    e6.preventDefault();
    this._editPick(kind, item);
    const el = e6.currentTarget;
    el.setPointerCapture(e6.pointerId);
    this._drag = { id: item.id, kind, el, pointerId: e6.pointerId, startX: e6.clientX, startY: e6.clientY, originalStyle: el.getAttribute("style"), moved: false };
  }
  _dragMove(e6) {
    const d3 = this._drag;
    if (!d3 || d3.pointerId !== e6.pointerId) return;
    const box = this.renderRoot.querySelector(".hpf-map").getBoundingClientRect(), b3 = this._model.bounds;
    d3.moved ||= Math.hypot(e6.clientX - d3.startX, e6.clientY - d3.startY) > 3;
    if (!d3.moved) return;
    const x2 = Math.max(22, Math.min(box.width - 22, e6.clientX - box.left)), y3 = Math.max(22, Math.min(box.height - 22, e6.clientY - box.top));
    d3.point = [Math.round(b3[0] + x2 / box.width * b3[2]), Math.round(b3[1] + y3 / box.height * b3[3])];
    d3.el.style.left = x2 / box.width * 100 + "%";
    d3.el.style.top = y3 / box.height * 100 + "%";
  }
  _dragEnd(e6, cancel = false) {
    const d3 = this._drag;
    if (!d3 || d3.pointerId !== e6.pointerId) return;
    this._drag = null;
    if (d3.el.hasPointerCapture(e6.pointerId)) d3.el.releasePointerCapture(e6.pointerId);
    if (d3.moved && !cancel) this.dispatchEvent(new CustomEvent("plan-position-changed", { detail: { kind: d3.kind, id: d3.id, point: d3.point }, bubbles: true, composed: true }));
    else if (cancel) d3.el.setAttribute("style", d3.originalStyle);
  }
  _editKey(e6, kind, item) {
    if (!this.editMode) return;
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e6.key];
    if (!delta) return;
    e6.preventDefault();
    this._editPick(kind, item);
    const p4 = kind === "marker" ? item.point : item.control || [(item.segment[0] + item.segment[2]) / 2, (item.segment[1] + item.segment[3]) / 2], b3 = this._model.bounds, step = e6.shiftKey ? 1 : 5;
    this.dispatchEvent(new CustomEvent("plan-position-changed", { detail: { kind, id: item.id, point: p4.map((v3, i7) => Math.max(b3[i7], Math.min(b3[i7] + b3[i7 + 2], v3 + delta[i7] * step))) }, bubbles: true, composed: true }));
  }
  _map(rooms) {
    const b3 = this._model.bounds, apertures = this._apertures(), markers = this._mapMarkers(rooms), pct = (v3, i7) => (v3 - b3[i7]) / b3[i7 + 2] * 100;
    const pointStyle = (p4) => `left:clamp(22px,${pct(p4[0], 0)}%,calc(100% - 22px));top:${pct(p4[1], 1)}%`;
    const previews = rooms.filter((r6) => this._photo(r6)), selected = previews.find((r6) => r6.id === this._previewRoom) || previews.find((r6) => r6.id === this._model.preview?.room) || previews[0];
    return b2`<div class=${"hpf-viewport " + (this._zoom > 1 ? "is-zoomed" : "")} style=${`aspect-ratio:${b3[2]}/${b3[3]}`} @pointerdown=${this._planDown} @pointermove=${this._planMove} @pointerup=${this._planUp} @pointercancel=${(e6) => this._planUp(e6, true)} @click=${(e6) => {
      if (performance.now() < (this._suppressMapClick || 0)) {
        e6.preventDefault();
        e6.stopImmediatePropagation();
      }
    }} @keydown=${this._planKey}>
    <div class=${"hpf-map " + (this.editMode ? "is-editing" : "")} style=${`aspect-ratio:${b3[2]}/${b3[3]};transform:translate(${this.editMode ? 0 : this._pan[0]}px,${this.editMode ? 0 : this._pan[1]}px) scale(${this.editMode ? 1 : this._zoom})`}>
      <svg class="hpf-drawing" viewBox=${b3.join(" ")} role="img" aria-label=${"Plan du " + (this._config.floor || this._model.floor || "niveau")}><title>Pièces et équipements</title><defs>${rooms.map((r6, i7) => w`<clipPath id=${"hpf-room-" + this._instance + "-" + i7} clipPathUnits="objectBoundingBox"><path d=${r6.path || `M${r6.x} ${r6.y}h${r6.w}v${r6.h}h${-r6.w}Z`} transform=${`scale(${1 / r6.w} ${1 / r6.h}) translate(${-r6.x} ${-r6.y})`}/></clipPath>`)}</defs>${rooms.map((r6) => w`<path class=${`hpf-room-floor ${this._lights(r6).some((id) => this._state(id)?.state === "on") ? "is-lit" : ""} ${r6.id === this._selected ? "is-selected" : ""} ${this._matches(r6) ? "" : "is-muted"}`} d=${r6.path || ""}/>`)}${o6(this._model.artwork)}</svg>
      ${c4(rooms, (r6) => r6.id, (r6) => {
      const [x2, y3, w2, h5] = [r6.x, r6.y, r6.w, r6.h], l4 = r6.label || [x2 + w2 / 2, y3 + h5 / 2], temp = this._temperature(r6), opens = this._openings(r6).some((id) => this._state(id)?.state === "on"), problems = this._problems(r6);
      return b2`<button class=${`hpf-zone ${opens ? "has-opening" : ""} ${this._matches(r6) ? "" : "is-muted"}`} style=${`left:${pct(x2, 0)}%;top:${pct(y3, 1)}%;width:${w2 / b3[2] * 100}%;height:${h5 / b3[3] * 100}%;clip-path:url(#hpf-room-${this._instance}-${rooms.indexOf(r6)})`} aria-label=${r6.name + ", " + this._status(r6)} aria-pressed=${r6.id === this._selected} @pointerenter=${(e6) => {
        if (e6.pointerType === "mouse" && this._photo(r6)) this._previewRoom = r6.id;
      }} @focus=${() => {
        if (this._photo(r6)) this._previewRoom = r6.id;
      }} @click=${(e6) => this._select(r6, e6.currentTarget)}><span class="hpf-room-name" ?hidden=${r6.hide_label} style=${`left:${(l4[0] - x2) / w2 * 100}%;top:${(l4[1] - y3) / h5 * 100}%`}><strong><span class="hpf-name-full">${r6.short || r6.name}</span><span class="hpf-name-micro">${r6.micro || r6.short || r6.name}</span>${opens || problems.length ? b2`<span class=${"hpf-room-alert " + (problems.length ? "hpf-problem" : "")}>!</span>` : A}</strong>${temp ? this._climateMapReading(r6) : this._lights(r6).some((id) => this._state(id)?.state === "on") ? b2`<span class="hpf-dot"></span>` : A}</span></button>`;
    })}
      <svg class="hpf-aperture-layer" viewBox=${b3.join(" ")} aria-hidden="true">${apertures.map((a3) => {
      const s6 = a3.segment;
      if (!s6 || s6.length !== 4) return A;
      const p4 = `M${s6[0]} ${s6[1]}L${s6[2]} ${s6[3]}`, o9 = this._state(a3.opening_entity), c6 = this._state(a3.cover_entity), pos = this._coverValue(a3.cover_entity), vertical = s6[0] === s6[2], shift = Number.isFinite(a3.shutter_offset) ? Math.max(-40, Math.min(40, a3.shutter_offset)) : vertical ? -12 : 12, parallel = `M${s6[0] + (vertical ? shift : 0)} ${s6[1] + (vertical ? 0 : shift)}L${s6[2] + (vertical ? shift : 0)} ${s6[3] + (vertical ? 0 : shift)}`;
      return w`${o9?.state === "on" ? w`<path class="aperture-halo" d=${p4}/>` : A}<path class=${"aperture-line " + (o9?.state === "on" ? "is-open" : "")} d=${p4} data-map-aperture=${a3.cover_entity || a3.command_entity || a3.opening_entity ? a3.id : A} @click=${(e6) => this._aperture(a3, this.renderRoot.querySelector(`[data-aperture="${CSS.escape(a3.id)}"]`))}/>${a3.leaf ? w`${a3.show_swing === false ? A : w`<path class=${"aperture-swing " + (o9?.state === "on" ? "is-open" : "")} d=${`M${s6[2]} ${s6[3]}Q${a3.leaf[2]} ${s6[3]} ${a3.leaf[2]} ${a3.leaf[3]}`}/>`}<path class=${"aperture-leaf " + (o9?.state === "on" ? "is-open" : "")} d=${o9?.state === "on" ? `M${a3.leaf[0]} ${a3.leaf[1]}L${a3.leaf[2]} ${a3.leaf[3]}` : p4}/>` : A}${a3.cover_entity ? w`<path class="shutter-track" d=${parallel}/>${pos !== null ? w`<path class="shutter-fill" d=${parallel} pathLength="100" stroke-dasharray=${`${100 - pos} 100`}/>` : A}${this._mode === "covers" && a3.control ? w`<path class="aperture-leader" d=${`M${(s6[0] + s6[2]) / 2} ${(s6[1] + s6[3]) / 2}L${a3.control[0]} ${a3.control[1]}`}/>` : A}` : A}`;
    })}</svg>
      ${apertures.filter((a3) => a3.cover_entity || a3.command_entity || a3.opening_entity).map((a3) => {
      const p4 = a3.control || [(a3.segment[0] + a3.segment[2]) / 2, (a3.segment[1] + a3.segment[3]) / 2], o9 = this._state(a3.opening_entity), c6 = this._state(a3.cover_entity), r6 = rooms.find((r7) => r7.id === a3.room);
      return b2`<button data-aperture=${a3.id} class=${`hpf-aperture ${a3.cover_entity ? "has-cover" : ""} ${this._mode === "covers" ? "show-value" : ""} ${o9?.state === "on" ? "is-open" : ""} ${r6 && this._matches(r6) ? "" : "is-muted"}`} style=${pointStyle(p4)} aria-label=${a3.name + (a3.cover_entity ? ", " + this._coverLabel(a3.cover_entity) : "")} @pointerdown=${(e6) => this._dragStart(e6, "aperture", a3)} @pointermove=${this._dragMove} @pointerup=${(e6) => this._dragEnd(e6)} @pointercancel=${(e6) => this._dragEnd(e6, true)} @keydown=${(e6) => this._editKey(e6, "aperture", a3)} @click=${(e6) => this._aperture(a3, e6.currentTarget)} data-edit-selected=${this._editSelection === "aperture:" + a3.id}><span class="hpf-aperture-mark">${icon5(a3.cover_entity ? "blinds" : o9?.state === "off" ? "door-closed" : "door-open")}${a3.cover_entity ? b2`<span>${this._coverValue(a3.cover_entity) === 0 ? "Fermé" : this._coverValue(a3.cover_entity) === 100 ? "Ouvert" : this._coverValue(a3.cover_entity) !== null ? this._coverValue(a3.cover_entity) + " %" : "?"}</span>` : A}</span></button>`;
    })}
      ${markers.filter((m3) => this._markerVisible(m3)).map((m3) => {
      const state = this._state(m3.entity), light = m3.entity.startsWith("light."), group = m3.noticeGroup, level = group?.level, alert = level === "priority";
      return b2`<button data-marker=${m3.id} data-equipment-notice=${group?.key || A} data-edit-selected=${this._editSelection === "marker:" + m3.id} class=${"hpf-room-marker " + (this._markerMuted(m3) ? "is-muted " : "") + (alert ? "is-alert " : "") + (group ? "hpf-equipment-notice " + level + " " : "") + (m3.anchored ? "hpf-notice-anchor " : "") + (group?.critical ? "is-critical " : "") + (light ? "is-light " : "") + (light && state?.state === "on" ? "is-on" : "")} style=${pointStyle(m3.point)} aria-label=${group ? `${m3.name || group.label}, ${group.notices.length} signalement${group.notices.length > 1 ? "s" : ""} : ${group.notices.map((n7) => n7.details.join(", ")).join("; ")}` : this._lightMarkerLabel(m3.entity)} @pointerdown=${(e6) => this._dragStart(e6, "marker", m3)} @pointermove=${this._dragMove} @pointerup=${(e6) => this._dragEnd(e6)} @pointercancel=${(e6) => this._dragEnd(e6, true)} @keydown=${(e6) => this._editKey(e6, "marker", m3)} @click=${(e6) => group && !this.editMode ? this._openEquipmentNotices({ ...group, label: m3.name || group.label }, e6.currentTarget) : this._markerTap(m3)}>${this._entityIcon(m3.equipmentEntity || m3.entity, m3.icon && m3.icon !== "smoke" ? ICON[m3.icon] || m3.icon : void 0)}${group ? b2`<span class="hpf-notice-count" aria-hidden="true">${group.notices.length}</span>` : A}</button>`;
    })}

    </div>
      ${!this.editMode && selected && this._model.preview ? b2`<div class="hpf-photo-shortcut hpf-scene-entry" style=${`left:${pct(this._model.preview.x, 0)}%;top:${pct(this._model.preview.y, 1)}%;width:${this._model.preview.w / b3[2] * 100}%;height:${this._model.preview.h / b3[3] * 100}%`}><button class="hpf-preview-image" data-preview-open @click=${(e6) => this._select(selected, e6.currentTarget)} aria-label=${"Explorer " + selected.name}><img src=${this._photo(selected)} alt=""><span class="hpf-entry-label">Explorer la pièce ${icon5("mdi:arrow-expand-all")}</span></button><div class="hpf-preview-navigation">${previews.length > 1 ? b2`<button data-preview-prev aria-label="Pièce précédente" @click=${() => this._cyclePreview(rooms, -1)}>‹</button>` : A}<button data-preview-name @click=${(e6) => this._select(selected, e6.currentTarget)} aria-label=${"Explorer " + selected.name}>${selected.short || selected.name}</button>${previews.length > 1 ? b2`<button data-preview-next aria-label="Pièce suivante" @click=${() => this._cyclePreview(rooms, 1)}>›</button>` : A}</div></div>` : A}
      ${!this.editMode ? b2`<div class="hpf-plan-camera" role="group" aria-label="Zoom du plan"><button data-plan-zoom="out" aria-label="Réduire le plan" ?disabled=${this._zoom <= 1} @click=${() => this._planZoom(-0.3)}>−</button><button data-plan-zoom="reset" aria-label="Recentrer le plan" @click=${() => {
      this._zoom = 1;
      this._pan = [0, 0];
    }}>${Math.round(this._zoom * 100)} %</button><button data-plan-zoom="in" aria-label="Agrandir le plan" ?disabled=${this._zoom >= 3} @click=${() => this._planZoom(0.3)}>+</button></div>` : A}
    </div>`;
  }
  render() {
    this._observed = /* @__PURE__ */ new Set();
    this._roomEntityCache = /* @__PURE__ */ new Map();
    this._noticeCache = null;
    if (!this._model) return b2`<ha-card><section class="hpf-home">${this._levelSelector()}<div class="hpf-empty" role="status">${this._error || "Chargement du plan…"}</div></section></ha-card>`;
    this._prepareLightMarkers();
    const rooms = this._rooms(), lights = [...new Set(rooms.flatMap((r6) => this._lights(r6)))].filter((id) => this._state(id)?.state === "on"), openingIds = [...new Set(rooms.flatMap((r6) => this._openings(r6)))], open = openingIds.filter((id) => this._state(id)?.state === "on"), unknown = openingIds.filter((id) => !known3(this._state(id))), problems = [...new Set(rooms.flatMap((r6) => this._problems(r6)))];
    if (this.editMode) return b2`<ha-card><section class="hpf-home hpf-placement">${this._map(rooms)}<div class="hpf-placement-caption">Glisser un repère · flèches du clavier pour ajuster</div></section></ha-card>`;
    if (this._isRoomWorkspace()) return b2`${this._roomWorkspace(rooms)}${this._prefs ? preferenceDrawer(this) : A}`;
    const climateRows = this._climateRows(rooms), hasClimate = climateRows.length > 0, heatConflicts = climateRows.filter((r6) => r6.info.status === "conflict").length;
    return b2`<ha-card><section class="hpf-home" aria-label="Plan et commandes de la maison"><header class="hpf-head"><div class="hpf-heading"><span class="hpf-home-mark">${icon5("house")}</span><div><h2>${this._config.name || "Maison"}</h2><span class="hpf-floor-name">${this._config.floor || this._model.floor}</span></div></div>${this._levelSelector()}</header>
      <div class="hpf-tools"><div class="hpf-glance"><button data-light-count aria-pressed=${this._mode === "lights"} @click=${() => this._mode = this._mode === "lights" ? "" : "lights"}>${icon5("lightbulb")}${lights.length} lumière${lights.length > 1 ? "s" : ""}</button><button data-open-count aria-pressed=${this._mode === "openings"} @click=${() => this._mode = this._mode === "openings" ? "" : "openings"}>${icon5("door-open")}${open.length} ouverture${open.length > 1 ? "s" : ""}${unknown.length ? " · " + unknown.length + " ?" : ""}</button></div><div class="hpf-view" role="group" aria-label="Présentation"><button aria-pressed=${this._view === "plan"} @click=${() => this._view = "plan"}>Plan</button><button aria-pressed=${this._view === "rooms"} @click=${() => this._view = "rooms"}>Pièces</button></div></div>
      <div class="hpf-modebar" role="group" aria-label="Informations sur le plan">${MODES2.map(([mode, i7, rawLabel]) => {
      const climate = mode === "temperature" && hasClimate, label2 = climate ? "Chauffage" : rawLabel;
      return b2`<button data-mode=${mode} aria-pressed=${this._mode === mode} aria-label=${label2} @click=${() => this._mode = mode}>${icon5(climate ? "mdi:thermostat" : i7)}${mode === "openings" || climate ? b2`<span class="hpf-mode-long">${label2}</span><span class="hpf-mode-short">${climate ? "Chauff." : "Ouv."}</span>` : label2}</button>`;
    })}</div>
      ${this._mode === "lights" ? b2`<button class="hpf-floor-covers" data-floor-lights @click=${(e6) => {
      this._opener = e6.currentTarget;
      this._selected = null;
      this._quick = null;
      this._floorLights = true;
      this._floorClimate = false;
      this._floorCovers = false;
      this._floorGroup = "current";
      this._showAlerts = false;
      this._focusSheet();
    }}>${icon5("lightbulb")}Toutes les lumières du niveau · ${this._lightGroups(rooms)[0].ids.length}${icon5("chevron-right")}</button>` : A}
      ${this._mode === "temperature" && hasClimate ? b2`<button class="hpf-floor-covers" data-floor-climate @click=${(e6) => this._openFloorClimate(e6.currentTarget)}>${icon5("mdi:thermostat")}Chauffage du niveau · ${this._climateRows(rooms).length} zones${icon5("chevron-right")}</button>` : A}
      ${this._mode === "covers" ? b2`<button class="hpf-floor-covers" data-floor-covers @click=${(e6) => {
      this._opener = e6.currentTarget;
      this._selected = null;
      this._quick = null;
      this._floorCovers = true;
      this._floorClimate = false;
      this._floorLights = false;
      this._floorGroup = "current";
      this._showAlerts = false;
      this._focusSheet();
    }}>${icon5("blinds")}Tous les volets du niveau · ${this._windowCovers(rooms).length}${icon5("chevron-right")}</button>` : A}
      ${!rooms.length ? b2`<div class="hpf-empty">Ajoutez un plan local et ses pièces dans l’éditeur de la carte.</div>` : this._view === "plan" ? this._map(rooms) : b2`<div class="hpf-room-grid">${rooms.filter((r6) => this._matches(r6)).map((r6) => b2`<button class=${"hpf-room-tile " + (this._problems(r6).length ? "has-opening" : "")} data-room=${r6.id} @click=${(e6) => this._select(r6, e6.currentTarget)}>${icon5(r6.icon)}<strong>${r6.name}</strong><small>${this._status(r6)}</small></button>`)}</div>`}
      ${this._view === "plan" ? b2`<div class="hpf-map-legend"><span class="opening-key">${icon5("door-open")}Ouverture physique</span><span class="cover-key">${icon5("blinds")}${this._mode === "covers" ? "Volet · % d’ouverture" : "Toucher pour commander"}</span></div>` : A}
      <footer class="hpf-notice-footer" aria-label="Résumé des signalements"><span class="hpf-footer-copy" aria-live="polite">${!this._notices(rooms).length ? heatConflicts ? `${heatConflicts} retour${heatConflicts > 1 ? "s" : ""} de chauffage à vérifier` : unknown.length ? `${unknown.length} état${unknown.length > 1 ? "s" : ""} d’ouverture inconnu${unknown.length > 1 ? "s" : ""}` : "Rien à signaler" : A}</span>${NOTICE_LEVELS.map((level) => {
      const rows = this._notices(rooms).filter((n7) => n7.level === level);
      return rows.length ? b2`<button data-alerts=${level === "priority" ? "" : A} data-notice-summary=${level} class=${"hpf-notice-chip " + level + (rows.some((n7) => n7.critical) ? " is-critical" : "")} @click=${(e6) => this._openNotices(level, e6.currentTarget)}>${icon5(level === "priority" ? "circle-alert" : level === "ready" ? "mdi:check-circle-outline" : level === "battery" ? "mdi:battery-alert-variant-outline" : level === "maintenance" ? "mdi:wrench-outline" : "mdi:information-outline")}<span>${{ priority: "Alertes", ready: "À récupérer", battery: "Piles", maintenance: "Entretien", info: "Actifs" }[level]}</span><strong>${rows.length}</strong></button>` : A;
    })}</footer>
      ${this._sheet(rooms)}${this._feedback ? b2`<div class="hpf-state" role="status" aria-live="polite">${this._feedback}</div>` : A}${this._registryError ? b2`<div class="hpf-state">${this._registryError}</div>` : A}${this._error ? b2`<div class="hpf-state is-error" role="alert">${this._error}</div>` : A}
    </section></ha-card>`;
  }
};
var HomePlanCardEditor = class extends i4 {
  static properties = { hass: {}, _config: { state: true }, _room: { state: true }, _marker: { state: true }, _formReady: { state: true }, _formError: { state: true }, _baseModel: { state: true }, _apertureId: { state: true }, _coverEdit: { state: true }, _noticeDraft: { state: true }, _editorTab: { state: true } };
  static styles = i`:host{display:block} .fields{display:grid;gap:14px}.fields>[hidden]{display:none!important}.fields>home-plan-card{width:100%;min-width:0}.fields details{border-top:1px solid var(--divider-color);padding:8px 0}.fields summary{padding:8px 0;cursor:pointer}select,input{box-sizing:border-box;font:inherit;width:100%;min-height:44px;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;padding:8px}label{display:grid;gap:8px}h3{font-size:16px;margin:8px 0}p{font-size:13px;color:var(--secondary-text-color)}.row{display:flex;gap:8px}.row>*{flex:1}button{font:inherit;min-height:44px;border:0;border-radius:8px;padding:8px 12px;background:var(--secondary-background-color);color:var(--primary-text-color);cursor:pointer}a{color:var(--primary-color)}
    .section-order ol{margin:0 0 8px;padding:0;list-style:none}
    .section-order li{display:grid;grid-template-columns:minmax(0,1fr) 44px 44px;align-items:center;gap:6px;padding:4px 0}
    .section-order li span{overflow-wrap:anywhere}
    .section-order li button{display:grid;place-items:center;padding:0}
    .section-order button:disabled{opacity:.38;cursor:default}
    .section-order button:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
  `;
  constructor() {
    super();
    this._instance = ++cardInstance;
    this._roomPanel = "";
    this._config = { rooms: [], apertures: [], markers: [] };
    this._room = "";
    this._marker = "";
    this._formReady = !!customElements.get("ha-form");
    this._formError = "";
    this._editorEpoch = 0;
    this._editorTab = "plan";
  }
  connectedCallback() {
    super.connectedCallback();
    const epoch = ++this._editorEpoch;
    this._prepareForm(epoch);
  }
  disconnectedCallback() {
    this._editorEpoch++;
    clearTimeout(this._editorWait);
    super.disconnectedCallback();
  }
  async _prepareForm(epoch) {
    if (customElements.get("ha-form")) {
      this._formReady = true;
      return;
    }
    try {
      const helpers = await window.loadCardHelpers?.();
      const tile = helpers?.createCardElement({ type: "tile", entity: "sun.sun" });
      await tile?.constructor.getConfigElement?.();
    } catch {
    }
    if (epoch !== this._editorEpoch || !this.isConnected) return;
    const ready = await Promise.race([customElements.whenDefined("ha-form").then(() => true), new Promise((resolve) => {
      this._editorWait = setTimeout(() => resolve(false), 6e3);
    })]);
    clearTimeout(this._editorWait);
    if (epoch === this._editorEpoch && this.isConnected) {
      this._formReady = ready;
      this._formError = ready ? "" : "Éditeur natif indisponible. Fermez puis rouvrez l’éditeur de la carte.";
    }
  }
  setConfig(config) {
    this._rootConfig = validateConfig(config);
    if (!planLevels(this._rootConfig).some((l4) => l4.id === this._level)) this._level = "primary";
    this._config = levelConfig(this._rootConfig, this._level);
    if (!this._config.rooms.some((r6) => r6.id === this._room)) this._room = this._config.rooms[0]?.id || "";
  }
  _switchLevel(id) {
    this._level = id;
    this._baseModel = null;
    this._marker = "";
    this._apertureId = "";
    this._coverEdit = null;
    this.setConfig(this._rootConfig);
    this.requestUpdate();
  }
  _change(patch) {
    const local = {}, shared2 = {};
    for (const [k2, v3] of Object.entries(patch)) (LEVEL_FIELDS.includes(k2) ? local : shared2)[k2] = v3;
    let root = { ...this._rootConfig, ...shared2 };
    if (this._level === "primary") root = { ...root, ...local };
    else root = { ...root, levels: root.levels.map((l4) => l4.id === this._level ? { ...l4, ...local } : l4) };
    this._rootConfig = root;
    this._config = levelConfig(root, this._level);
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: copy2(root) }, bubbles: true, composed: true }));
  }
  _roomChange(patch) {
    this._change({ rooms: this._config.rooms.map((r6) => r6.id === this._room ? { ...r6, ...patch } : r6) });
  }
  _sectionEditor(room) {
    const order = sectionOrder(room.section_order ?? this._config.section_order);
    const move2 = async (key, step) => {
      const i7 = order.indexOf(key), next = i7 + step;
      if (i7 < 0 || next < 0 || next >= order.length) return;
      [order[i7], order[next]] = [order[next], order[i7]];
      this._roomChange({ section_order: order });
      await this.updateComplete;
      const row = this.renderRoot.querySelector('[data-section-key="' + key + '"]');
      const button = row?.querySelector('[data-step="' + step + '"]:enabled') || row?.querySelector("button:enabled");
      button?.focus();
    };
    const reset = () => this._change({ rooms: this._config.rooms.map((r6) => {
      if (r6.id !== this._room) return r6;
      const next = { ...r6 };
      delete next.section_order;
      return next;
    }) });
    return b2`<details class="section-order">
      <summary>Ordre des blocs de commande</summary>
      <p>Les blocs sans équipement restent masqués. En première position, le chauffage s’ouvre automatiquement.</p>
      <ol aria-label="Ordre des blocs" aria-live="polite">
        ${c4(order, (key) => key, (key, i7) => b2`<li data-section-key=${key}>
          <span>${i7 + 1}. ${sectionLabels[key]}</span>
          ${[-1, 1].map((step) => b2`<button type="button" data-step=${step}
            aria-label=${(step < 0 ? "Monter · " : "Descendre · ") + sectionLabels[key]}
            ?disabled=${i7 + step < 0 || i7 + step >= order.length} @click=${() => move2(key, step)}>
            ${icon5(step < 0 ? "chevron-up" : "chevron-down")}
          </button>`)}
        </li>`)}
      </ol>
      <button type="button" data-order-reset ?disabled=${!room.section_order?.length}
        @click=${reset}>Rétablir l’ordre par défaut</button>
    </details>`;
  }
  _noticeChange(id, patch) {
    if ("entity" in patch && !validEntity(patch.entity)) return;
    this._change({ notification_rules: this._config.notification_rules.map((r6) => {
      if (r6.id !== id) return r6;
      const next = { ...r6, ...patch };
      if (next.states === null) next.states = [];
      for (const k2 of ["below", "above"]) if (next[k2] === null || next[k2] === "") delete next[k2];
      return next;
    }) });
  }
  _noticeEditor(form) {
    const draft = this._noticeDraft || { entity: "", level: "maintenance", label: "" };
    return b2`<details><summary>Alertes et informations</summary>${form(this._config, [{ name: "notification_scope", selector: { select: { options: [{ value: "plan", label: "Pièces du plan" }, { value: "home", label: "Toutes les zones de la maison" }] } } }, { name: "notification_excluded_areas", selector: { area: { multiple: true } } }, { name: "notification_excluded_entities", selector: { entity: { multiple: true } } }, { name: "notification_opening_entities", selector: { entity: { multiple: true, filter: { domain: "binary_sensor" } } } }], { notification_scope: "Périmètre du résumé", notification_excluded_areas: "Zones à exclure du résumé", notification_excluded_entities: "Équipements à exclure du résumé", notification_opening_entities: "Contacts physiques supplémentaires" }, (value) => this._change(value))}
      ${this._config.notification_rules.map((rule) => {
      const source2 = this.hass?.states[rule.state_entity || rule.entity], options2 = [...new Set([...source2?.attributes?.options || [], ...rule.states || [], source2?.state, "on", "off", "finished", "replace", "empty", "low"].filter(Boolean))], mode = rule.below !== void 0 ? "below" : rule.above !== void 0 ? "above" : "states";
      return b2`<details><summary>${rule.label || this.hass?.states[rule.entity]?.attributes.friendly_name || rule.entity}</summary>${form(rule, [{ name: "entity", selector: { entity: {} } }, { name: "state_entity", selector: { entity: {} } }, { name: "level", selector: { select: { options: [{ value: "priority", label: "Priorité" }, { value: "ready", label: "À récupérer" }, { value: "battery", label: "Piles" }, { value: "maintenance", label: "Entretien" }, { value: "info", label: "Information" }, { value: "ignore", label: "Ne pas signaler" }] } } }, { name: "label", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }], { icon: "Icône (facultative)", entity: "Équipement", state_entity: "Source de l’état (facultative)", level: "Catégorie", label: "Libellé" }, (value) => this._noticeChange(rule.id, value))}<label>Condition<select .value=${mode} @change=${(e6) => {
        const next = { ...rule };
        delete next.states;
        delete next.below;
        delete next.above;
        next[e6.target.value] = e6.target.value === "states" ? ["on"] : e6.target.value === "below" ? 20 : 0;
        this._change({ notification_rules: this._config.notification_rules.map((r6) => r6.id === rule.id ? next : r6) });
      }}><option value="states">État précis</option><option value="below">Valeur inférieure ou égale</option><option value="above">Valeur supérieure ou égale</option></select></label>${form(rule, mode === "states" ? [{ name: "states", selector: { select: { multiple: true, custom_value: true, options: options2 } } }] : [{ name: mode, selector: { number: { mode: "box", min: -1e5, max: 1e5, step: 0.1 } } }], { states: "États à signaler", below: "Seuil bas (≤)", above: "Seuil haut (≥)" }, (value) => this._noticeChange(rule.id, value))}${rule.unless ? b2`<p>Une exception d’état est configurée et conservée pour cet équipement.</p>` : A}<button @click=${() => this._change({ notification_rules: this._config.notification_rules.filter((r6) => r6.id !== rule.id) })}>Retirer cette règle</button></details>`;
    })}
      <h3>Ajouter un signalement</h3>${form(draft, [{ name: "entity", selector: { entity: {} } }, { name: "label", selector: { text: {} } }, { name: "level", selector: { select: { options: [{ value: "priority", label: "Priorité" }, { value: "ready", label: "À récupérer" }, { value: "battery", label: "Piles" }, { value: "maintenance", label: "Entretien" }, { value: "info", label: "Information" }] } } }], { entity: "Équipement", label: "Libellé", level: "Catégorie" }, (value) => this._noticeDraft = value)}<button ?disabled=${!validEntity(draft.entity)} @click=${() => {
      const id = "notice-" + Date.now().toString(36);
      this._change({ notification_rules: [...this._config.notification_rules, { ...draft, id, states: ["on"] }] });
      this._noticeDraft = null;
    }}>Ajouter la règle</button><p>Seuls les états en cours sont comptés. Les règles modifient ce résumé, sans créer de notification externe ni commander d’équipement.</p></details>`;
  }
  _allMarkers() {
    const map = new Map((this._baseModel?.markers || []).map((m3) => [m3.id, m3]));
    for (const m3 of this._config.markers) map.set(m3.id, { ...map.get(m3.id), ...m3 });
    const preview3 = this.renderRoot.querySelector("home-plan-card");
    for (const m3 of preview3?._model ? preview3._mapMarkers(preview3._rooms()) : []) {
      if (m3.generated && !map.has(m3.id)) map.set(m3.id, { id: m3.id, room: m3.room, entity: m3.entity, name: m3.name, point: m3.point, notification_only: true });
    }
    return [...map.values()];
  }
  _allApertures() {
    const map = new Map((this._baseModel?.apertures || []).map((m3) => [m3.id, m3]));
    for (const m3 of this._config.apertures) map.set(m3.id, { ...map.get(m3.id), ...m3 });
    return [...map.values()];
  }
  _markerChange(patch) {
    const current = this._allMarkers().find((m3) => m3.id === this._marker);
    if (!current) return;
    const next = { ...current, ...patch };
    if (next.schedule && (current.entity !== next.entity || !next.status_entity?.startsWith("sensor."))) next.schedule = null;
    if (next.off_deadline_entity && current.entity !== next.entity) next.off_deadline_entity = null;
    const markers = [...this._config.markers], index = markers.findIndex((m3) => m3.id === next.id);
    if (index < 0) markers.push(next);
    else markers[index] = next;
    this._change({ markers });
  }
  _apertureChange(id, patch) {
    const merged = this._allApertures().find((m3) => m3.id === id);
    if (!merged) return;
    this._change({ apertures: [...this._config.apertures.filter((m3) => m3.id !== id), { ...merged, ...patch }] });
  }
  _position(e6) {
    e6.stopPropagation();
    const { kind, id, point } = e6.detail;
    if (kind === "marker") {
      this._marker = id;
      this._markerChange({ point });
    } else {
      this._apertureId = id;
      this._apertureChange(id, { control: point });
    }
  }
  _picked(e6) {
    e6.stopPropagation();
    this._room = e6.detail.room;
    if (e6.detail.kind === "marker") {
      this._marker = e6.detail.id;
      this._apertureId = "";
    } else {
      this._apertureId = e6.detail.id;
      this._marker = "";
    }
  }
  _newMarker(entity) {
    const r6 = this._config.rooms.find((r7) => r7.id === this._room), base = this._baseModel?.rooms?.find((x2) => x2.id === this._room), id = "marker-" + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)), point = copy2(r6?.label || base?.label || [0, 0]);
    this._change({ markers: [...this._config.markers, { id, room: this._room, name: entity ? this.hass?.states[entity]?.attributes.friendly_name || entity : "Équipement", point, ...entity ? { entity } : {} }] });
    this._marker = id;
    this._apertureId = "";
  }
  _placeLights() {
    const preview3 = this.renderRoot.querySelector("home-plan-card"), r6 = preview3?._rooms().find((r7) => r7.id === this._room);
    if (!r6) return;
    const existing = new Set(this._allMarkers().map((m3) => m3.entity)), ids = preview3._lights(r6).filter((id) => !existing.has(id));
    const markers = ids.map((entity, i7) => ({ id: "light-" + entity.replaceAll(".", "-"), room: r6.id, entity, name: preview3._name(entity), point: [(r6.label?.[0] || r6.x + r6.w / 2) + (i7 - (ids.length - 1) / 2) * 35, (r6.label?.[1] || r6.y + r6.h / 2) - 40] }));
    this._change({ markers: [...this._config.markers, ...markers] });
    if (markers.length) this._marker = markers[0].id;
  }
  render() {
    if (!this._formReady) return b2`<p>${this._formError || "Chargement de l’éditeur natif…"}</p>`;
    const r6 = this._config.rooms.find((r7) => r7.id === this._room), m3 = this._allMarkers().find((m4) => m4.id === this._marker), a3 = this._allApertures().find((a4) => a4.id === this._apertureId), cover = this._coverEdit || a3?.cover_entity, policy = this._config.cover_options.find((p4) => p4.entity === cover) || { entity: cover, kind: "shutter", max_position: 100 };
    const form = (data, schema, labels2, change) => b2`<ha-form .hass=${this.hass} .data=${data} .schema=${schema} .computeLabel=${(s6) => labels2[s6.name] || s6.name} @value-changed=${(e6) => {
      e6.stopPropagation();
      change(e6.detail.value);
    }}></ha-form>`;
    return b2`<div class="fields">
      ${planLevels(this._rootConfig || this._config).length > 1 ? b2`<label>Niveau<select data-editor-level .value=${this._level} @change=${(e6) => this._switchLevel(e6.target.value)}>${planLevels(this._rootConfig).map((l4) => b2`<option value=${l4.id}>${l4.name}</option>`)}</select></label>` : A}
      <label>Pièce<select .value=${this._room} @change=${(e6) => {
      this._room = e6.target.value;
      this._marker = "";
      this._apertureId = "";
    }}><option value="">Choisir une pièce</option>${this._config.rooms.map((r7) => b2`<option value=${r7.id}>${r7.name || r7.id}</option>`)}</select></label>
      ${r6 ? b2`<label><input type="checkbox" .checked=${!!(r6.compact_controls ?? this._config.compact_controls)} @change=${(e6) => this._roomChange({ compact_controls: e6.target.checked })}> Commandes compactes de la pièce</label>` : A}
      ${r6 && (r6.compact_controls ?? this._config.compact_controls) ? this._sectionEditor(r6) : A}
      ${r6 ? b2`<label>Vue par défaut de cette pièce<select data-room-default-view .value=${r6.default_view || (r6.scene_url || r6.scene ? "3d" : "illustration")} @change=${(e6) => this._roomChange({ default_view: e6.target.value })}><option value="illustration">Illustration</option><option value="2d">Plan 2D</option><option value="3d" ?disabled=${!(r6.scene_url || r6.scene)}>Vue 3D</option></select></label>` : A}
      ${r6 && (r6.scene_url || r6.scene) ? b2`<div class="row" role="group" aria-label="Écrans de configuration"><button data-editor-tab="plan" aria-pressed=${this._editorTab === "plan"} @click=${() => this._editorTab = "plan"}>Plan et repères</button><button data-editor-tab="scene" aria-pressed=${this._editorTab === "scene"} @click=${() => this._editorTab = "scene"}>Pièce 2D / 3D</button></div>` : A}
      ${this._editorTab === "scene" && r6 && (r6.scene_url || r6.scene) ? b2`<home-plan-room-editor .room=${r6} .hass=${this.hass} @room-scene-changed=${(e6) => {
      e6.stopPropagation();
      this._roomChange({ scene: e6.detail.scene });
    }} @room-binding-changed=${(e6) => {
      e6.stopPropagation();
      this._roomChange({ scene_entities: e6.detail.entities });
    }} @room-scene-reset=${(e6) => {
      e6.stopPropagation();
      this._change({ rooms: this._config.rooms.map((x2) => {
        if (x2.id !== r6.id) return x2;
        const next = { ...x2 };
        delete next.scene;
        return next;
      }) });
    }}></home-plan-room-editor>` : A}
      <home-plan-card ?hidden=${this._editorTab === "scene" && !!(r6?.scene_url || r6?.scene)} .editorConfig=${this._config} .hass=${this.hass} .editMode=${true} @plan-model-loaded=${(e6) => {
      e6.stopPropagation();
      this._baseModel = e6.detail.model;
    }} @plan-item-selected=${this._picked} @plan-position-changed=${this._position}></home-plan-card>
      ${r6 ? b2`<div class="row"><button @click=${() => this._newMarker()}>Ajouter un repère</button><button @click=${this._placeLights}>Placer les lumières</button></div>
        <label>Repère<select .value=${this._marker} @change=${(e6) => {
      this._marker = e6.target.value;
      this._apertureId = "";
    }}><option value="">Choisir sur le plan</option>${this._allMarkers().filter((m4) => m4.room === r6.id).map((m4) => b2`<option value=${m4.id}>${m4.name || m4.entity || m4.id}</option>`)}</select></label>
        ${m3 ? b2`${form(m3, [
      { name: "name", selector: { text: {} } },
      { name: "entity", selector: { entity: {} } },
      { name: "icon", selector: { icon: {} } },
      { name: "notification_only", selector: { boolean: {} } },
      ...m3.entity?.startsWith("light.") ? [
        { name: "status_entity", selector: { entity: {} } },
        ...!m3.schedule ? [{ name: "off_deadline_entity", selector: { entity: { filter: { domain: ["sensor", "input_datetime"] } } } }] : [],
        { name: "hide_when_unavailable", selector: { boolean: {} } }
      ] : []
    ], {
      name: "Libellé",
      entity: "Équipement",
      icon: "Icône personnalisée (facultative)",
      notification_only: "Afficher seulement si un signalement est actif",
      status_entity: "Entité de suivi (facultative)",
      off_deadline_entity: "Extinction prévue (capteur horodaté ou date et heure)",
      hide_when_unavailable: "Masquer si la lumière ou le suivi est indisponible"
    }, (value) => this._markerChange({
      ...value,
      ...m3.status_entity && !value.status_entity ? { status_entity: null } : {},
      ...m3.off_deadline_entity && !value.off_deadline_entity ? { off_deadline_entity: null } : {}
    }))}
        ${m3.schedule ? b2`<details><summary>Horaires et prolongation</summary>
          ${form(m3.schedule, [
      "weekday_entity",
      "weekend_entity",
      "off_entity",
      "extension_entity",
      "script_entity",
      ...["enabled_entity", "vacation_entity", "vacation_mode_entity"].filter((k2) => m3.schedule[k2])
    ].map((name) => ({
      name,
      required: true,
      selector: { entity: { filter: { domain: name === "script_entity" ? "script" : ["enabled_entity", "vacation_mode_entity"].includes(name) ? "input_boolean" : "input_datetime" } } }
    })), {
      weekday_entity: "Allumage en semaine",
      weekend_entity: "Allumage le week-end",
      off_entity: "Extinction",
      enabled_entity: "Programme actif",
      vacation_mode_entity: "Mode vacances",
      vacation_entity: "Allumage en vacances",
      extension_entity: "Extinction exceptionnelle (date et heure)",
      script_entity: "Script de prolongation"
    }, (value) => {
      if (Object.keys(m3.schedule).every((key) => validEntity(value[key]))) this._markerChange({ schedule: value });
    })}
          <button @click=${() => this._markerChange({ schedule: null })}>Retirer la prolongation du repère</button>
        </details>` : A}
        <div class="row"><label>Position X<input type="number" .value=${String(m3.point?.[0] ?? 0)} @change=${(e6) => this._markerChange({ point: [Number(e6.target.value), m3.point?.[1] || 0] })}></label><label>Position Y<input type="number" .value=${String(m3.point?.[1] ?? 0)} @change=${(e6) => this._markerChange({ point: [m3.point?.[0] || 0, Number(e6.target.value)] })}></label></div><button @click=${() => {
      this._change({ markers: this._config.markers.filter((x2) => x2.id !== m3.id), ...this._baseModel?.markers?.some((x2) => x2.id === m3.id) ? { markers: [...this._config.markers.filter((x2) => x2.id !== m3.id), { ...m3, entity: null, schedule: null, off_deadline_entity: null }] } : {} });
      this._marker = "";
    }}>Retirer ce repère</button>` : A}
        <details><summary>Équipements et zone de la pièce</summary>${form(r6, [{ name: "name", selector: { text: {} } }, { name: "area_id", selector: { area: {} } }, { name: "auto_area", selector: { boolean: {} } }, { name: "entities", selector: { entity: { multiple: true } } }, { name: "favorite_entities", selector: { entity: { multiple: true } } }, { name: "excluded_entities", selector: { entity: { multiple: true } } }, { name: "temperature_entity", selector: { entity: { filter: { domain: ["sensor", "climate"] } } } }, { name: "presence_entity", selector: { entity: { filter: { domain: "binary_sensor" } } } }, { name: "temperature_attribute", selector: { select: { options: [{ value: "", label: "État du capteur" }, { value: "current_temperature", label: "Température ambiante du chauffage" }] } } }, { name: "climate_entities", selector: { entity: { multiple: true, filter: { domain: "climate" } } } }, { name: "light_entity", selector: { entity: { filter: { domain: "light" } } } }, { name: "light_group", selector: { entity: { filter: { domain: "light" } } } }, { name: "cover_group", selector: { entity: { filter: { domain: "cover" } } } }, { name: "opening_group", selector: { entity: { filter: { domain: "binary_sensor" } } } }], { name: "Nom de la pièce", area_id: "Zone Home Assistant", auto_area: "Suivre les équipements de cette zone", entities: "Équipements ajoutés à cette pièce", favorite_entities: "Accès rapides dans la fiche", excluded_entities: "Équipements automatiques à masquer", temperature_entity: "Température ambiante (facultative)", presence_entity: "Capteur de présence de la pièce", temperature_attribute: "Valeur à afficher", climate_entities: "Thermostats ajoutés (facultatif)", light_entity: "Éclairage principal", light_group: "Groupe natif des lumières", cover_group: "Groupe natif des volets", opening_group: "Groupe natif des fenêtres" }, (value) => this._roomChange(value))}<p>La température ambiante est explicitement choisie. Les mesures du four, du réfrigérateur et autres appareils restent dans leurs fiches.</p></details>
        <details ?open=${!!a3}><summary>Fenêtres et portes</summary><label>Ouverture<select .value=${this._apertureId || ""} @change=${(e6) => {
      this._apertureId = e6.target.value;
      this._marker = "";
    }}><option value="">Choisir une ouverture</option>${this._allApertures().filter((a4) => a4.room === r6.id).map((a4) => b2`<option value=${a4.id}>${a4.name || a4.id}</option>`)}</select></label>${a3 ? b2`${form(a3, [{ name: "opening_entity", selector: { entity: { filter: { domain: "binary_sensor" } } } }, { name: "cover_entity", selector: { entity: { filter: { domain: "cover" } } } }, { name: "command_entity", selector: { entity: { filter: { domain: "switch" } } } }], { opening_entity: "Contact physique", cover_entity: "Volet associé", command_entity: "Commande motorisée" }, (value) => this._apertureChange(a3.id, value))}<div class="row">${[0, 1].map((i7) => b2`<label>${i7 ? "Position Y" : "Position X"}<input type="number" .value=${String(a3.control?.[i7] ?? 0)} @change=${(e6) => {
      const p4 = copy2(a3.control || [0, 0]);
      p4[i7] = Number(e6.target.value);
      this._apertureChange(a3.id, { control: p4 });
    }}></label>`)}</div>` : A}</details>
        <details><summary>Course et type d’un volet / écran</summary>${form({ entity: cover }, [{ name: "entity", selector: { entity: { filter: { domain: "cover" } } } }], { entity: "Volet ou écran" }, (value) => this._coverEdit = value.entity)}${cover ? form(policy, [{ name: "kind", selector: { select: { options: [{ value: "shutter", label: "Volet" }, { value: "screen", label: "Écran de projection" }] } } }, { name: "max_position", selector: { number: { min: 1, max: 100, mode: "box", unit_of_measurement: "%" } } }, { name: "invert_position", selector: { boolean: {} } }], { kind: "Type", max_position: "Course maximale depuis cette carte", invert_position: "Inverser le sens de la position" }, (value) => this._change({ cover_options: [...this._config.cover_options.filter((p4) => p4.entity !== cover), { ...policy, ...value }] })) : A}<p>Les écrans sont exclus des commandes de volets groupées. La limite s’applique aux commandes de cette carte.</p></details>
      ` : A}
      ${this._noticeEditor(form)}
      <details><summary>Groupes de volets par niveau</summary>${this._config.cover_groups.map((g2) => b2`${form(g2, [{ name: "name", selector: { text: {} } }, { name: "entities", selector: { entity: { multiple: true, filter: { domain: "cover" } } } }], { name: "Nom du niveau", entities: "Volets ou groupes de ce niveau" }, (value) => this._change({ cover_groups: this._config.cover_groups.map((x2) => x2.id === g2.id ? { ...x2, ...value } : x2) }))}<button @click=${() => this._change({ cover_groups: this._config.cover_groups.filter((x2) => x2.id !== g2.id) })}>Retirer ce niveau</button>`)}<button @click=${() => this._change({ cover_groups: [...this._config.cover_groups, { id: "level-" + Date.now().toString(36), name: "Autre niveau", entities: [] }] })}>Ajouter un niveau</button></details>
      <details><summary>Réglages de la carte</summary><label>Nom de la carte<input .value=${this._config.name || "Maison"} @change=${(e6) => this._change({ name: e6.target.value })}></label><label>Fichier du plan<input .value=${this._config.model_url || ""} placeholder="/local/maison/plan.json" @change=${(e6) => this._change({ model_url: e6.target.value })}></label></details>
      <p>Enregistrer la carte pour conserver les positions. Les associations ci-dessus concernent cette carte ; elles ne déplacent pas les appareils dans les zones HA.</p><a href=${this._config.documentation_url || "https://github.com/smornierHA/ha-board"} target="_blank" rel="noopener noreferrer">Documentation du plan</a>
    </div>`;
  }
};
if (!customElements.get("home-plan-card")) customElements.define("home-plan-card", HomePlanCard);
if (!customElements.get("home-plan-card-editor")) customElements.define("home-plan-card-editor", HomePlanCardEditor);
window.customCards ||= [];
if (!window.customCards.some((c6) => c6.type === "home-plan-card")) window.customCards.push({ type: "home-plan-card", name: "Plan de la maison", description: "Pièces, volets, lumières, ouvertures et équipements", preview: true, documentationURL: "https://github.com/smornierHA/ha-board" });
export {
  HomePlanCard,
  HomePlanCardEditor,
  VERSION,
  coverPosition,
  coverText,
  known3 as known,
  levelConfig,
  planLevels,
  sanitizeArtwork,
  validEntity,
  validateConfig
};
