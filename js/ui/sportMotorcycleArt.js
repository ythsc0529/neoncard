/* One original fully-faired sport silhouette for skills and summon results. */
(function(global){
    function render({wheelClass='sport-wheel'}={}) {
        const wheel=(x,y)=>`<g class="${wheelClass}"><circle cx="${x}" cy="${y}" r="39" fill="#242e36"/><circle cx="${x}" cy="${y}" r="26" fill="#405d87"/><circle cx="${x}" cy="${y}" r="18" fill="#b4c4c2"/><path d="M${x-19} ${y-19} L${x+19} ${y+19} M${x+19} ${y-19} L${x-19} ${y+19}" stroke="#202b35" stroke-width="6"/><circle cx="${x}" cy="${y}" r="6" fill="#202b35"/></g>`;
        return `<g class="sport-motorcycle" data-body="full-fairing">
            ${wheel(80,285)}${wheel(322,285)}
            <path d="M80 285 L159 225 L221 257 L195 284Z" fill="#53616d"/>
            <path d="M99 274 L173 265 L181 280 L108 294Z" fill="#66747d"/><path d="M108 278 L163 273" stroke="#c5cebf" stroke-width="5"/>
            <path d="M65 179 L148 192 L182 211 L120 217 L87 203Z" fill="#3c64ac"/>
            <path d="M77 182 L128 192 L123 199 L86 194Z" fill="#dc6650" stroke="none"/>
            <path d="M128 201 H185 L195 213 H139Z" fill="#222d37"/>
            <path d="M166 205 Q177 168 217 174 L247 193 L252 218 H184Z" fill="#466ab0"/>
            <path d="M183 187 Q204 179 223 191" stroke="#94b0dc" fill="none" stroke-width="5"/>
            <path d="M270 180 L271 137 Q298 142 312 183Z" fill="#9bb8ca"/>
            <path d="M282 153 L294 170" stroke="#e0ebe4" stroke-width="5"/>
            <path d="M282 202 L322 285" stroke="#879da7" stroke-width="9"/>
            <path class="sport-fairing" d="M176 216 L233 204 L269 175 L316 178 L351 205 L316 227 L293 263 L272 282 L203 278 L172 252Z" fill="#3d62aa"/>
            <path d="M269 175 L300 192 L351 205 L310 211 L286 199 L233 204" fill="#222f44"/>
            <path d="M302 193 L341 204 L313 208Z" fill="#f3edbd" stroke-width="3"/>
            <path d="M240 221 L289 211 L267 246 L227 255Z" fill="#1d2d40"/>
            <path d="M240 224 L268 220 M237 235 L262 231" stroke="#a8c553" stroke-width="6"/>
            <path d="M206 265 L279 253 L270 273 L217 272Z" fill="#a7bfda" stroke-width="3"/>
            <path d="M282 257 Q317 238 349 257 L340 265 Q318 252 292 268Z" fill="#3d62aa"/>
            <path d="M285 184 L294 172 L312 172" fill="none" stroke="#222f44" stroke-width="7"/>
            <g class="sport-rider">
                <path d="M185 160 L218 145 L249 163 L264 189 L235 212 L193 202Z" fill="#303b4b"/>
                <path d="M190 165 L212 165 L242 188 L229 199 L196 189Z" fill="#496ba6"/>
                <path d="M221 148 L215 132" stroke="#d7b394" stroke-width="13"/>
                <path d="M181 113 Q176 76 211 76 Q249 76 253 109 L236 139 L195 137Z" fill="#28364b"/>
                <path d="M207 93 L250 99 L246 115 L211 117Z" fill="#b5d7dc"/>
                <path d="M188 97 L199 82 L221 82" fill="none" stroke="#7197d0" stroke-width="5"/>
                <path d="M240 166 L259 190 L283 187" fill="none" stroke="#303b4b" stroke-width="15"/>
                <path d="M280 187 L289 190" stroke="#202d3e" stroke-width="11"/>
                <path d="M202 206 L239 232 L219 265" fill="none" stroke="#29374b" stroke-width="17"/>
                <path d="M216 266 H238" stroke="#1d293b" stroke-width="12"/>
            </g>
        </g>`;
    }
    global.SportMotorcycleArt={render};
})(window);
