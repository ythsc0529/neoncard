/* Original ink-and-paper atlas. Reading progress is read only. */
(function(root) {
    const distanceScale=2;
    const world={width:3000,height:2100,offsetX:450,offsetY:300,maxZoom:2.4};
    const terrainBounds={x:-world.offsetX/distanceScale,y:-world.offsetY/distanceScale,width:world.width/distanceScale,height:world.height/distanceScale};
    const spreadPath=d=>d.replace(/-?\d*\.?\d+/g,value=>String(Number(value)*distanceScale));
    const railMain='M-145 250C-40 250 40 290 118 310S238 352 312 330 405 309 452 324 570 345 632 319 716 286 787 313 934 351 1050 290';
    const railStreet='M452 324C412 360 371 384 344 414S319 470 279 486 192 499 147 514';
    const railRecycle='M632 319C662 360 712 400 705 452S665 504 660 550';
    const riverStart=[990,300];
    const riverCurves=[
        [940,380,1040,470,980,540],[930,580,1000,610,950,660],
        [946,680,954,700,950,720],[940,785,890,820,860,880],
        [830,950,780,970,750,1040],[725,1100,710,1150,690,1180],
        [650,1250,600,1310,565,1370],[535,1430,500,1450,480,1530],
        [450,1590,380,1660,350,1780]
    ];
    const river=`M${riverStart.join(' ')}${riverCurves.map(c=>'C'+c.join(' ')).join('')}`;
    const riverPoints=[{x:riverStart[0],y:riverStart[1]}];
    let riverOrigin=riverStart;
    for(const c of riverCurves) {
        const [x0,y0]=riverOrigin;
        for(let i=1;i<=40;i++) {const t=i/40,u=1-t;riverPoints.push({x:u*u*u*x0+3*u*u*t*c[0]+3*u*t*t*c[2]+t*t*t*c[4],y:u*u*u*y0+3*u*u*t*c[1]+3*u*t*t*c[3]+t*t*t*c[5]});}
        riverOrigin=c.slice(4);
    }
    function distanceToLine(point,a,b) {
        const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy||1)));
        return Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy);
    }
    function distanceToCourse(point,points) {let distance=Infinity;for(let i=1;i<points.length;i++)distance=Math.min(distance,distanceToLine(point,points[i-1],points[i]));return distance;}
    const waterDistance=point=>distanceToCourse(point,riverPoints);
    const roadNodes={
        wasteGate:[460,575],westHub:[650,600],northFog:[520,-70],
        bridgeWest:[870,720],bridgeEast:[1030,720],valleyHub:[1160,770],
        towerGate:[1580,600],towerFoot:[1700,800],towerFog:[2100,-70],
        westBank:[650,900],streetGate:[570,1010],farm:[450,740],lookout:[260,840],
        southHub:[500,1150],southWest:[590,1180],southEast:[790,1180],
        forestHub:[1050,1200],eastHub:[1320,1000],recycleWest:[1320,1100],recycleEast:[1630,1100],
        riverHuts:[1100,950],villageEdge:[360,1120],southFog:[190,1450],scrapFog:[2310,1430]
    };
    const roadEdges=[
        {from:'wasteGate',to:'westHub',kind:'main',requires:['waste'],via:[[535,580],[600,600]]},
        {from:'westHub',to:'bridgeWest',kind:'main',requires:['waste','valley'],via:[[740,630],[820,680]]},
        {from:'bridgeWest',to:'bridgeEast',kind:'main',requires:['waste','valley'],bridge:true},
        {from:'bridgeEast',to:'valleyHub',kind:'main',requires:['valley'],via:[[1090,755]]},
        {from:'valleyHub',to:'towerGate',kind:'main',requires:['valley','tower'],via:[[1270,700],[1400,640],[1510,620]]},
        {from:'westHub',to:'westBank',kind:'main',requires:['waste','street'],via:[[690,710],[680,820]]},
        {from:'westBank',to:'streetGate',kind:'main',requires:['street'],via:[[620,955]]},
        {from:'streetGate',to:'southHub',kind:'main',requires:['street'],via:[[535,1085]]},
        {from:'southHub',to:'southWest',kind:'main',requires:['street','recycle'],via:[[550,1180]]},
        {from:'southWest',to:'southEast',kind:'main',requires:['street','recycle'],bridge:true},
        {from:'southEast',to:'forestHub',kind:'main',requires:['street','recycle'],via:[[890,1180],[980,1210]]},
        {from:'forestHub',to:'recycleWest',kind:'main',requires:['recycle'],via:[[1160,1200],[1250,1140]]},
        {from:'towerGate',to:'towerFoot',kind:'minor',requires:['tower'],via:[[1660,670],[1700,745]]},
        {from:'towerFoot',to:'recycleEast',kind:'minor',requires:['tower','recycle'],via:[[1710,890],[1670,1010]]},
        {from:'valleyHub',to:'eastHub',kind:'minor',requires:['valley','recycle'],via:[[1220,840],[1270,930]]},
        {from:'eastHub',to:'recycleWest',kind:'minor',requires:['recycle'],via:[[1300,1050]]},
        {from:'westHub',to:'farm',kind:'minor',requires:['waste','street'],via:[[570,650],[500,700]]},
        {from:'farm',to:'westBank',kind:'minor',requires:['street'],via:[[490,820],[560,865]]},
        {from:'streetGate',to:'villageEdge',kind:'minor',requires:['street'],via:[[485,1045],[410,1080]]},
        {from:'villageEdge',to:'southFog',kind:'minor',requires:['street'],via:[[300,1220],[250,1340]]},
        {from:'westHub',to:'northFog',kind:'minor',requires:['waste'],via:[[640,420],[600,200]]},
        {from:'towerGate',to:'towerFog',kind:'minor',requires:['tower'],via:[[1750,430],[1940,220]]},
        {from:'recycleEast',to:'scrapFog',kind:'minor',requires:['recycle'],via:[[1840,1200],[2080,1290]]},
        {from:'westBank',to:'lookout',kind:'trail',requires:['street'],via:[[520,835],[390,800]]},
        {from:'valleyHub',to:'riverHuts',kind:'trail',requires:['valley'],via:[[1175,860]]}
    ];
    function roadShape(edge) {
        const points=[roadNodes[edge.from],...(edge.via||[]),roadNodes[edge.to]].map(([x,y])=>({x,y}));
        const samples=[points[0]],parts=[`M${points[0].x} ${points[0].y}`];let last=points[0];
        const line=end=>{const steps=Math.max(1,Math.ceil(Math.hypot(end.x-last.x,end.y-last.y)/6));for(let i=1;i<=steps;i++)samples.push({x:last.x+(end.x-last.x)*i/steps,y:last.y+(end.y-last.y)*i/steps});parts.push(`L${end.x} ${end.y}`);last=end;};
        for(let i=1;i<points.length-1;i++) {
            const a=points[i-1],b=points[i],c=points[i+1],ab=Math.hypot(b.x-a.x,b.y-a.y),bc=Math.hypot(c.x-b.x,c.y-b.y),radius=Math.min(30,ab*.28,bc*.28);
            const start={x:b.x+(a.x-b.x)*radius/ab,y:b.y+(a.y-b.y)*radius/ab},end={x:b.x+(c.x-b.x)*radius/bc,y:b.y+(c.y-b.y)*radius/bc};
            line(start);for(let step=1;step<=12;step++){const t=step/12,u=1-t;samples.push({x:u*u*start.x+2*u*t*b.x+t*t*end.x,y:u*u*start.y+2*u*t*b.y+t*t*end.y});}
            parts.push(`Q${b.x} ${b.y} ${end.x} ${end.y}`);last=end;
        }
        line(points.at(-1));return {d:parts.join(''),samples};
    }
    const roadShapes=roadEdges.map(roadShape);
    function limitCamera(camera,width,height) {
        const zoom=Math.max(Math.min(width/world.width,height/world.height),Math.min(world.maxZoom,camera.zoom));
        const axis=(position,size,extent)=>extent<=size?(size-extent)/2:Math.min(0,Math.max(size-extent,position));
        return {zoom,x:axis(camera.x,width,world.width*zoom),y:axis(camera.y,height,world.height*zoom)};
    }
    function centerCamera(point,zoom,width,height) {
        return limitCamera({zoom,x:width/2-point.x*zoom,y:height/2-point.y*zoom},width,height);
    }
    function zoomCamera(camera,zoom,point,width,height) {
        const next=limitCamera({...camera,zoom},width,height).zoom,ratio=next/camera.zoom;
        return limitCamera({zoom:next,x:point.x-(point.x-camera.x)*ratio,y:point.y-(point.y-camera.y)*ratio},width,height);
    }
    function panCamera(camera,dx,dy,width,height) {return limitCamera({...camera,x:camera.x+dx,y:camera.y+dy},width,height);}
    const regions = [
        {id:'waste',chapter:'main_1',name:'破碎程式碼荒原',zone:'虛擬第 7 區',x:202,y:265,color:'#d6d5cc',description:'灰白天色下，亂碼、斷劍與懸崖交錯。故事從這道破碎的防線開始。'},
        {id:'valley',chapter:'main_2',name:'手搖飲流域',zone:'虛擬第 8 區',x:488,y:367,labelOffset:[200,-110],color:'#efb82d',description:'液態山脈環抱琥珀色的紅茶河，黑色珍珠散落河岸。白色高鐵穿越這片甜膩的流域。'},
        {id:'tower',chapter:'main_3',name:'至高數據塔',zone:'虛擬第 1 區',x:790,y:264,color:'#a8b6e9',description:'冷白色的幾何高塔俯視地面，數據面板與訊號線向中央匯聚。'},
        {id:'street',chapter:'main_4',name:'草東街・山海',zone:'虛擬第 4 區',x:264,y:522,color:'#9eb9a5',description:'斑駁磚牆、昏黃街燈與無弦吉他。街道深處的「山海」居酒屋，是怪人們碰面的地方。'},
        {id:'recycle',chapter:'main_5',name:'資源回收筒',zone:'虛擬第 9 區 / 系統底層',x:740,y:600,color:'#d8b65c',description:'報廢程式、廢棄檔案與顯卡堆成垃圾山。這片位於系統底層的區域，與數據塔的邊界相接。'}
    ].map(region=>({...region,artX:region.x,artY:region.y,x:region.x*distanceScale,y:region.y*distanceScale}));
    const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function accessible(progress, chapter, node=0) {
        return !!(progress?.unlockedNodes?.[`${chapter}_${node}`] || progress?.completedNodes?.[`${chapter}_${node}`]);
    }
    function context(chapter,node=0) {
        if(chapter==='main_3') return Number(node)>=4?'valley':'tower';
        if(chapter==='main_4') return Number(node)>=4?'tower':'street';
        if(chapter==='main_5'&&Number(node)===2) return 'tower';
        if(chapter==='main_6'||chapter==='main_7') return 'recycle';
        return regions.find(r=>r.chapter===chapter)?.id||'waste';
    }
    function visibleRegions(progress) { return regions.filter(r=>accessible(progress,r.chapter)); }
    const ink = 'stroke="#171717" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
    function label(x,y,title,sub) {
        return `<g class="atlas-map-label" transform="translate(${x} ${y})"><rect x="-126" y="-20" width="252" height="52" rx="2" fill="#fffdf7" fill-opacity=".9"/><path d="M-105 9H105" stroke="#8e8977" stroke-width="1"/><text y="3" text-anchor="middle" class="atlas-place">${title}</text><text y="26" text-anchor="middle" class="atlas-zone">${sub}</text></g>`;
    }
    // This is a window into a larger landmass; explored territory has no enclosing coastline.
    const terrainExtent=`M${terrainBounds.x} ${terrainBounds.y}h${terrainBounds.width}v${terrainBounds.height}h${-terrainBounds.width}Z`;
    const mountain=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="m-29 17 27-51 33 51" fill="#c5c7b2" stroke="#575b4c" stroke-width="2"/><path d="m-2-34-6 21 9-5 8 11m-8-11 13 35" fill="none" stroke="#575b4c" stroke-width="1.5"/></g>`;
    const tree=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})" stroke="#445449" stroke-width="1.7" stroke-linejoin="round"><path d="M0-22-12-3h6L-15 9H15L6-3h6Z" fill="#8faaa0"/><path d="M0 9v9"/></g>`;
    function cloud(x,y,s=1) {
        return `<path transform="translate(${x} ${y}) scale(${s})" d="M-140-38q-20-33 14-48-1-33 34-35 17-30 49-14 28-21 53-1 35-13 51 17 40-3 43 31 34 17 16 47 13 32-22 44-11 29-47 24-27 23-58 2-31 16-53-12-39 2-45-29-29-7-35-26Z" fill="#d9ded1" stroke="#a9b4a6" stroke-width="1.5"/>`;
    }
    function futureFog() {
        return `<g class="atlas-future-fog" transform="scale(${distanceScale})" aria-label="尚未探索的世界" pointer-events="none"><rect x="${terrainBounds.x}" y="${terrainBounds.y}" width="${terrainBounds.width}" height="${terrainBounds.height}" fill="#c7cec1" mask="url(#atlas-fog-mask)"/>
        <g fill="#e2e5d9" opacity=".3" filter="url(#atlas-mist-soft)"><path d="M-400-100Q-100-180 158-76T667-71 1117-127L1400-140V-220H-400ZM-400 759Q-191 658 15 769T465 819 902 749 1400 803V980H-400Z"/><path d="M1120-220Q1002 51 1140 255T1099 649 1160 980H1400V-220Z"/></g>
        <g class="atlas-fog-name"><text x="225" y="-73" text-anchor="middle">迷霧未散</text><text x="1160" y="295" text-anchor="middle">未探索的世界</text><text x="454" y="801" text-anchor="middle">迷霧未散</text></g></g>`;
    }
    function roads(progress) {
        const known=new Set(visibleRegions(progress).map(r=>r.id));
        const visible=roadEdges.map((edge,index)=>({edge,index})).filter(({edge})=>edge.requires.every(id=>known.has(id)));
        const degree={};for(const {edge} of visible)for(const id of [edge.from,edge.to])degree[id]=(degree[id]||0)+1;
        return `<g class="atlas-road-network" aria-hidden="true">${visible.map(({edge,index})=>{
            const d=roadShapes[index].d,main=edge.kind==='main';
            const surface=`<g class="atlas-road ${edge.kind}"><path d="${d}" fill="none" stroke="${main?'#6e6550':'#9b8b68'}" stroke-width="${main?14:edge.kind==='minor'?6:2.5}" ${edge.kind==='trail'?'stroke-dasharray="4 7"':''}/>${edge.kind==='trail'?'':`<path d="${d}" fill="none" stroke="${main?'#ded5b7':'#f0e2bf'}" stroke-width="${main?10:3.3}"/>`}${main&&!edge.bridge?`<path d="${d}" fill="none" stroke="#a89c77" stroke-width="1.2" stroke-dasharray="8 10"/>`:''}</g>`;
            if(!edge.bridge)return surface;
            const [x1,y1]=roadNodes[edge.from],[x2,y2]=roadNodes[edge.to],length=Math.hypot(x2-x1,y2-y1);
            return `${surface}<g class="atlas-road-bridge" transform="translate(${x1} ${y1}) rotate(${Math.atan2(y2-y1,x2-x1)*180/Math.PI})"><rect x="0" y="-9" width="${length}" height="18" fill="#d1b883" stroke="#625e4d" stroke-width="2"/><path d="M0-12H${length}M0 12H${length}" fill="none" stroke="#4e5649" stroke-width="3"/>${Array.from({length:Math.floor(length/12)},(_,i)=>`<path d="M${i*12+6}-8v16" stroke="#a18f6a" stroke-width="1"/>`).join('')}</g>`;
        }).join('')}<g fill="#c5b998" stroke="#676650" stroke-width="1.5">${Object.entries(degree).filter(([,n])=>n>=3).map(([id])=>{const [x,y]=roadNodes[id];return `<circle cx="${x}" cy="${y}" r="7"/><path d="m${x+13} ${y+6}v-18m-7 0h18l-4-5h-14Z" fill="#d9cba4"/>`;}).join('')}</g></g>`;
    }
    function railway(progress) {
        const rail=original=>{const d=spreadPath(original);return `<g class="atlas-railway"><path d="${d}" fill="none" stroke="#706a51" stroke-width="13" stroke-dasharray="2.5 9"/><path d="${d}" fill="none" stroke="#454b3d" stroke-width="7"/><path d="${d}" fill="none" stroke="#f4e8c8" stroke-width="3"/></g>`;};
        return `${rail(railMain)}${accessible(progress,'main_4')?rail(railStreet):''}${accessible(progress,'main_5')?rail(railRecycle):''}
        <g transform="translate(956 660) rotate(8) scale(1.5)" stroke="#514e3c" stroke-width="2.5"><path d="M-20-13h40M-20 13h40"/><path d="M-19-17v8m12-8v8m14-8v8m12-8v8m-38 18v8m12-8v8m14-8v8m12-8v8"/></g>
        <g fill="#e9d6a3" stroke="#4f5545" stroke-width="2"><path d="${spreadPath('m168 313 24 6-3 12-24-6Z')}"/><path d="${spreadPath('m565 332 27-3 2 12-27 3Z')}"/>${accessible(progress,'main_4')?`<path d="${spreadPath('m169 495 26-7 3 11-26 8Z')}"/>`:''}</g>
        <g transform="translate(397 321)"><path d="M349 305h69q17 0 27 16h-96Z" fill="#fffdf7" stroke="#34382f" stroke-width="2"/><path d="M354 315h78" stroke="#d9654c" stroke-width="4"/><path d="M360 308h21m7 0h21" stroke="#718991" stroke-width="3"/></g>`;
    }
    function landmarkClear(point) {
        return ![[260,430,550,590],[835,600,1115,785],[1040,595,1312,664],[1440,350,1720,575],[390,900,670,1090],[1280,1015,1660,1250],[290,635,410,775],[345,780,465,870],[475,770,565,835],[980,800,1110,875],[1020,860,1150,990],[1100,1000,1200,1070],[415,695,480,755],[330,1080,395,1135]].some(([x1,y1,x2,y2])=>point.x>x1&&point.x<x2&&point.y>y1&&point.y<y2);
    }
    const roadCells=new Map();
    for(const shape of roadShapes)for(let i=1;i<shape.samples.length;i++) {
        const a=shape.samples[i-1],b=shape.samples[i];
        for(let x=Math.floor((Math.min(a.x,b.x)-48)/64);x<=Math.floor((Math.max(a.x,b.x)+48)/64);x++)for(let y=Math.floor((Math.min(a.y,b.y)-48)/64);y<=Math.floor((Math.max(a.y,b.y)+48)/64);y++) {
            const key=`${x}:${y}`;if(!roadCells.has(key))roadCells.set(key,[]);roadCells.get(key).push([a,b]);
        }
    }
    const roadDistance=point=>{let distance=Infinity;for(const [a,b] of roadCells.get(`${Math.floor(point.x/64)}:${Math.floor(point.y/64)}`)||[])distance=Math.min(distance,distanceToLine(point,a,b));return distance;};
    const railClearings=[[[236,620],[624,660],[904,648],[956,660],[1264,638],[1574,626],[2100,580]],[[904,648],[760,760],[688,828],[640,930],[558,972],[294,1028]],[[1264,638],[1370,800],[1410,904],[1330,1008],[1320,1100]]].map(points=>points.map(([x,y])=>({x,y})));
    const forestPatches=[[300,805,230,180],[575,1020,180,235],[1010,1120,250,160],[1230,760,155,220],[1100,930,140,180],[855,1320,250,155],[1545,870,145,135]];
    const forestTrees=[];
    for(let patch=0;patch<forestPatches.length;patch++) {
        const [cx,cy,rx,ry]=forestPatches[patch];
        for(let row=-Math.ceil(ry/28);row<=Math.ceil(ry/28);row++)for(let col=-Math.ceil(rx/28);col<=Math.ceil(rx/28);col++) {
            const x=cx+col*28+(row%2)*12+Math.sin(col*7+row*3+patch)*9,y=cy+row*28+Math.cos(col*3-row*5)*9;
            const angle=Math.atan2((y-cy)/ry,(x-cx)/rx),edge=.84+.12*Math.sin(angle*5+patch)+.08*Math.cos(angle*9);
            const p={x,y};if(((x-cx)/rx)**2+((y-cy)/ry)**2<edge&&waterDistance(p)>56&&roadDistance(p)>25&&railClearings.every(course=>distanceToCourse(p,course)>25)&&landmarkClear(p)&&Math.hypot(x-1100,y-950)>38)forestTrees.push([x,y,.72+(Math.abs(col+row)%4)*.1]);
        }
    }
    const forestMarkup=forestTrees.sort((a,b)=>a[1]-b[1]).map(v=>tree(...v)).join('');
    function landscape() {
        const ridge=[];for(let row=0;row<3;row++)for(let i=0;i<36;i++) {
            const x=-160+i*51+row*19,y=270+row*35+Math.sin(i*.6)*25;
            if(roadDistance({x,y})>37)ridge.push(mountain(x,y,.75+((i+row)%4)*.1));
        }
        const field=(x,y,w,h,angle)=>`<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M0 0h${w}v${h}H0Z" fill="#e6d7a6" stroke="#a69d74" stroke-width="1.5"/>${Array.from({length:Math.floor(h/7)},(_,i)=>`<path d="M4 ${i*7+4}h${w-8}" stroke="#b9ad80" stroke-width="1"/>`).join('')}<path d="M-4 0V${h}m${w+8} ${-h}V0" fill="none" stroke="#86896a" stroke-width="2"/></g>`;
        const stones=[];for(let row=0;row<7;row++)for(let col=0;col<14;col++) {
            const x=190+col*35+Math.sin(row+col)*10,y=395+row*35+Math.cos(col*2)*8;
            if(landmarkClear({x,y})&&roadDistance({x,y})>24)stones.push(`<path d="m${x} ${y} 6-5 10 2 5 5m-16 3 13 1" fill="none" stroke="#9b9b80" stroke-width="1.4"/>`);
        }
        return `<g class="atlas-geography" aria-hidden="true">
        <rect x="${-world.offsetX}" y="${-world.offsetY}" width="${world.width}" height="${world.height}" fill="#e6e1c7"/>
        <path d="M-450 145Q360 145 720 233T1490 216L2160 180 2270 390Q1610 316 1320 410T700 390 150 400-450 310Z" fill="#c9cdb5"/>
        <path d="M-450 340Q240 350 490 405T820 575L765 705 500 675 100 720-450 650Z" fill="#d5d0b7"/>
        <path d="M1030 390Q1310 285 1580 385T2200 470L2170 720 1840 735 1540 690 1310 640 1160 550Z" fill="#d2d8c2"/>
        <path d="M-450 710Q-10 645 370 720T745 855L760 1350 510 1480 50 1430-450 1270Z" fill="#d7ddbb"/>
        <path d="M1180 905Q1390 875 1590 980T2170 1110L2270 1520 1760 1610 1230 1460 1080 1210Z" fill="#c8c9af"/>
        <path d="M-170 330Q340 300 770 390T1500 390 2080 470M-120 355Q380 325 760 420T1460 430 2050 510M-100 380Q330 365 700 450T1390 470 1990 560" fill="none" stroke="#a9ae91" stroke-width="1.6"/>
        <path d="M1205 435Q1440 365 1640 443m-409 16q210-62 391 10m-370 14q178-41 338 15M1260 900q290-30 600 120m-587-85q277-24 563 111m-548-78q243-12 498 92M770 1370q230 60 410 0m-396 28q224 55 409-5" fill="none" stroke="#a4aa8e" stroke-width="1.7"/>
        <path d="${river}" fill="none" stroke="#d1d9b4" stroke-width="130"/>
        <g fill="#c7d3b0"><path d="M90 755Q170 600 360 670T650 840L700 1030 630 1190 710 1310 580 1280 450 1165 370 1020 150 950 70 845Z"/><path d="M1075 615Q1230 510 1350 630L1400 810 1280 935 1265 1160 1120 1285 1050 1450 755 1460 640 1350 715 1235 760 1090 940 995 1030 840Z"/><path d="M1450 750Q1540 680 1640 745L1700 860 1630 1010 1500 995 1410 900Z"/></g>
        <path d="${river}" fill="none" stroke="#8fa38a" stroke-width="42"/><path d="${river}" fill="none" stroke="#c1d0aa" stroke-width="32"/>
        ${ridge.join('')}${stones.join('')}
        ${[[310,650,75,38,-8],[330,715,82,45,-9],[360,790,70,40,12],[405,820,65,35,17],[480,780,66,35,18],[1000,825,78,40,9],[1040,880,65,38,-5],[1110,1010,75,40,10]].map(v=>field(...v)).join('')}
        ${forestMarkup}
        <g fill="none" stroke="#b8b196" stroke-width="1.4"><path d="M405 625q79 18 119-5m-120 20q85 19 129-4M770 575q40-28 103-19m-105 34q48-28 108-16M1170 1120q45-8 77 12m-75 3q44-5 72 13"/></g>
        </g>`;
    }
    function settlements(progress) {
        const hut=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})" stroke="#545d4c" stroke-width="1.8" stroke-linejoin="round"><path d="M-13 0v20h27V0" fill="#e2d7b8"/><path d="m-18 1 17-15 20 15Z" fill="#92937a"/><path d="M-3 20V8h9v12m-15-14h4m-4 4h4" fill="none"/></g>`;
        return `<g class="atlas-settlement-transition" aria-hidden="true">
        ${accessible(progress,'main_4')?`${hut(450,720,1)}${hut(430,858,.85)}${hut(480,910,.9)}${hut(365,1050,.8)}${hut(360,1100,1)}<path d="M415 746h48m-45 7h42m-53 317 24 13m-30-6 28 13m-134-247 13-5 16 5 7 8m-30-1 24 3" fill="none" stroke="#9c9d79" stroke-width="1.4"/>`:''}
        ${accessible(progress,'main_2')?`${hut(1100,930,1)}${hut(1060,924,.8)}<path d="m1070 959 55 4m-50 5 46 3" stroke="#9b9c7a" stroke-width="1.5"/>`:''}
        ${accessible(progress,'main_5')?`<g fill="#a4ada0" stroke="#65725e" stroke-width="1.5"><path d="m1470 982 6-18 15 4-5 19Zm55-42 5-20 18 6-7 19Zm70-8 8-23 18 7-6 22Z"/><path d="m1455 1002 19 3m-5 5 22-2m35-40 17 4m40-30 22 5" fill="none"/></g>`:''}
        ${accessible(progress,'main_3')&&accessible(progress,'main_5')?`<g fill="none" stroke="#79816a" stroke-width="1.5"><path d="M1735 787v-26m-10 5h20m-10-5q26 53 24 116m0 25v-25m-10 4h20m-10-4q-11 68-25 113m0 25v-25m-10 4h20"/></g>`:''}
        </g>`;
    }
    function waste() {
        return `<path d="m86 302 48-15 36 12 48-14 35 11 47-17 34 11" fill="none" stroke="#514f44" stroke-width="4"/><path d="m99 301 6 15m17-21 8 20m27-15 4 18m26-21 3 14m29-23 8 17m27-4 8 16m26-21 7 15m27-18 9 14" fill="none" stroke="#7b7764" stroke-width="2"/>
        <path d="m137 229 7-38m-18 12 32 6m69 21 13-37m-23 9 30 10m36 28 9-33m-19 11 28 7" fill="none" stroke="#36382e" stroke-width="4"/>
        <g fill="none" stroke="#7c7a67" stroke-width="1.7"><path d="m105 249 11-7 12 4m54-17 8-8 13 5m35 37 12-5m44-23 11-6m-68 76 11-4m-103-17 9-5"/></g>
        <g class="atlas-code"><text x="101" y="217">&lt;/&gt;</text><text x="281" y="203">01_</text></g>${label(202,265,'破碎程式碼荒原','第 7 區 / 防線')}`;
    }
    function valley(progress) {
        return `<path d="M375 280q12-58 33-14 18-56 38-14m68 8q19-73 41-13 22-53 40-1" fill="#9eb9a5" stroke="#4d5c47" stroke-width="2"/>
        <g fill="#38392c"><circle cx="418" cy="289" r="4"/><circle cx="435" cy="300" r="3"/><circle cx="514" cy="290" r="4"/><circle cx="534" cy="312" r="3"/><circle cx="459" cy="401" r="3"/><circle cx="395" cy="457" r="3"/></g>
        ${label(688,257,'手搖飲流域','第 8 區 / 液態山脈')}`;
    }
    function tower() {
        return `<path d="m709 230 39-18 85 2 45 20-38 18-91-1Z" fill="#bac0bd" stroke="#6d7469" stroke-width="2"/><path d="m719 231 33-12 79 3 35 12-32 10-82-1Z" fill="#e5e5d9" stroke="#7d8277" stroke-width="1.5"/>
        <path d="m790 109-39 85v36l39 12 40-12v-36Z" fill="#fffdf7" stroke="#30372f" stroke-width="3"/><path d="M790 109v133l40-48m-40 48-39-48m0 0h79" fill="none" stroke="#30372f" stroke-width="2"/>
        <path d="M776 142v71m28-72v72m-37-40h47m-55 23h63" stroke="#a8b6e9" stroke-width="5"/>
        <path d="m741 169-24 8v23l24-8Zm102 3 25 9v23l-25-9Z" fill="#a8b6e9" stroke="#30372f" stroke-width="2"/><path d="m724 181 11-3m116 8 12 4m-73-81V91m-8 8h16" fill="none" stroke="#d4654c" stroke-width="2.5"/>
        <path d="m737 237-37 32m147-29 34 29M755 298q41 8 79-5m-69 17q29 5 54-4" fill="none" stroke="#929a8b" stroke-width="2"/>${label(790,264,'至高數據塔','第 1 區 / THE IVORY SPIRE')}`;
    }
    function street() {
        return `<path d="M165 489q72-18 145-2m-81-62 4 77m28-70 4 71" fill="none" stroke="#9a947e" stroke-width="8"/>
        <g fill="#d9d0b6" stroke="#45463a" stroke-width="2"><path d="m175 465 0-30 32-10 0 39Z"/><path d="m209 459 0-39 28-7 0 39Z"/><path d="m241 458 0-28 27 5v31Z"/><path d="m167 485-10-19 22-5 9 19Z"/><path d="m287 491-8-23 24-6 8 23Z"/></g>
        <path d="m170 436 20-18 23 8m-8-6 18-20 23 13m-5 17 16-14 18 19" fill="#8e8e77" stroke="#45463a" stroke-width="2"/>
        <path d="m273 449 26-23 32 15 7 13Z" fill="#817568" stroke="#45463a" stroke-width="2"/><path d="M280 450v27h51v-24" fill="#bba385" stroke="#45463a" stroke-width="2"/><path d="M301 477v-18h12v18" fill="#66574b" stroke="#45463a" stroke-width="2"/>
        <rect x="286" y="442" width="38" height="17" fill="#efce72" stroke="#45463a" stroke-width="1.5"/><text x="305" y="455" text-anchor="middle" class="atlas-zone">山海</text>
        <path d="m181 453 15-4m18-16 16-4m-48 29 15-4m20-15 13-4m-63 48v-41q0-8 9-8" fill="none" stroke="#656657" stroke-width="1.6"/><path d="m170 435 6-6 5 7Z" fill="#efb82d" stroke="#45463a" stroke-width="1.5"/>
        ${label(264,522,'草東街・山海','第 4 區 / 街角與居酒屋')}`;
    }
    function recycle() {
        return `<path d="M580 495q44-49 112-47l37-15 52 22 45-3 54 33-11 21 17 23-31 23-4 21-52 12-48-7-44 13-47-16-46-2-25-30Z" fill="#a8af9f" stroke="#555c4e" stroke-width="2.5"/>
        <path d="m591 498 27 10 9 23 38 3 38 23 43-10 48 10 40-19 29-8m-240-17 12 27 38 8 35 22 49-9 43 9 41-19 14-22" fill="none" stroke="#737b68" stroke-width="2"/>
        <g stroke="#737b68" stroke-width="1.5"><path d="m601 494 9 17m27-41 7 20m27-30 4 18m28-17 3 18m60-19-3 19m30-3 7 18m33 3 15 7m-183 38-2 17m39-2-2 17m38-9-3 17m41-7 1 13"/></g>
        <g fill="#78877b" stroke="#3e4c40" stroke-width="2"><path d="m644 516 8-28 24 6-6 28Z"/><path d="m695 496-4-25 30-4 4 27Z"/><path d="m782 533 9-30 30 8-7 29Z"/></g>
        <g fill="#d3d6c5" stroke="#4f5949" stroke-width="2"><path d="m725 524 12-30 22 9-10 30Z"/><path d="m672 544 10-24 29 12-9 22Z"/></g>
        <path d="m657 500 12 3m29-23 19-3m22 26 13 6m42 12 19 6m-70 18q-30 17-44-4t-29 1" fill="none" stroke="#4f5949" stroke-width="2"/>
        ${label(740,600,'資源回收筒','第 9 區 / 系統底層')}`;
    }
    const drawings={waste,valley,tower,street,recycle};
    function render(progress,current='waste') {
        const known=new Set(visibleRegions(progress).map(r=>r.id));
        return `<svg xmlns="http://www.w3.org/2000/svg" class="atlas-drawing" viewBox="0 0 ${world.width} ${world.height}" aria-label="可拖曳的編年史世界地圖，點選地點查看介紹">
        <defs>
        <pattern id="atlas-dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".55" fill="#514e37" opacity=".16"/></pattern>
        <clipPath id="atlas-land"><path d="${terrainExtent}"/></clipPath>
        <filter id="atlas-fog-feather" filterUnits="userSpaceOnUse" x="${terrainBounds.x}" y="${terrainBounds.y}" width="${terrainBounds.width}" height="${terrainBounds.height}"><feGaussianBlur stdDeviation="40"/></filter>
        <filter id="atlas-mist-soft" filterUnits="userSpaceOnUse" x="${terrainBounds.x}" y="${terrainBounds.y}" width="${terrainBounds.width}" height="${terrainBounds.height}"><feGaussianBlur stdDeviation="32"/></filter>
        <mask id="atlas-fog-mask" maskUnits="userSpaceOnUse" x="${terrainBounds.x}" y="${terrainBounds.y}" width="${terrainBounds.width}" height="${terrainBounds.height}"><rect x="${terrainBounds.x}" y="${terrainBounds.y}" width="${terrainBounds.width}" height="${terrainBounds.height}" fill="#fff"/><path d="M-22 143Q144 44 353 96T690 81 912 128Q1036 202 987 334T1023 529 890 640 702 709 471 708 273 666 109 603-18 488-39 340-22 143Z" fill="#000" filter="url(#atlas-fog-feather)"/></mask>
        </defs>
        <rect width="${world.width}" height="${world.height}" fill="#c7cec1"/><g transform="translate(${world.offsetX} ${world.offsetY})">
        ${landscape()}
        ${known.has('valley')?`<g class="atlas-river"><path d="${river}" fill="none" stroke="#a17b37" stroke-width="42"/><path d="${river}" fill="none" stroke="#e3b85d" stroke-width="32"/></g>`:''}
        ${roads(progress)}
        ${known.has('valley')?railway(progress):''}
        ${settlements(progress)}
        ${known.has('valley')?'<text transform="translate(815 980) rotate(-62)" class="atlas-river-name">紅 茶 河</text>':''}
        ${regions.map(r=>known.has(r.id)?`<g data-region="${r.id}" transform="translate(${r.x-r.artX} ${r.y-r.artY})" role="button" tabindex="0" aria-label="查看${r.name}" aria-pressed="${r.id===current}">${drawings[r.id](progress)}</g>`:`<g aria-hidden="true">${cloud(r.x+8,r.y-18,.96)}<text x="${r.x}" y="${r.y-13}" text-anchor="middle" class="atlas-unknown">未探索區域</text></g>`).join('')}
        ${futureFog()}
        <rect x="${-world.offsetX}" y="${-world.offsetY}" width="${world.width}" height="${world.height}" fill="url(#atlas-dots)" pointer-events="none"/>
        ${known.has(current)?(()=>{const r=regions.find(r=>r.id===current),[dx,dy]=r.labelOffset||[0,0];return `<g transform="translate(${r.x+dx-126} ${r.y+dy-43})" class="atlas-marker" aria-label="目前章節所在區域" pointer-events="none"><path d="M0 0h96v22H14L6 30V22H0Z" fill="#c6543d" stroke="#34382e" stroke-width="2"/><text x="48" y="16" text-anchor="middle" class="atlas-here">目前章節</text></g>`;})():''}
        </g></svg>`;
    }
    function mount() {
        if(document.getElementById('chronicleMap')) return;
        const dialog=document.createElement('dialog');dialog.id='chronicleMap';dialog.className='chronicle-map';
        dialog.setAttribute('aria-labelledby','atlasTitle');
        dialog.innerHTML=`<header class="atlas-header"><div><span>NEONCARD / WORLD ATLAS</span><h2 id="atlasTitle">霓虹世界地圖</h2></div><button type="button" data-map-close aria-label="關閉地圖">關閉 ×</button></header><div class="atlas-body"><div class="atlas-caption"><p id="atlasContext"></p><div class="atlas-tools"><button type="button" data-map-fit>全圖</button><button type="button" data-map-locate>目前位置 ◎</button></div></div><div class="atlas-map-stage"><div class="atlas-viewport" tabindex="0" role="region" aria-label="可拖曳的世界地圖" aria-describedby="atlasMapHelp"><div class="atlas-canvas"></div></div><div class="atlas-map-legend" aria-hidden="true"><span>● 目前章節</span><span>╫ 鐵路</span><span class="atlas-legend-main">主幹道</span><span class="atlas-legend-minor">一般道路</span></div><div class="atlas-zoom-controls" role="group" aria-label="地圖縮放"><button type="button" data-map-plus aria-label="放大地圖">＋</button><output aria-label="地圖縮放比例">100%</output><button type="button" data-map-minus aria-label="縮小地圖">−</button></div></div><div class="atlas-inspector"><p class="atlas-hint" id="atlasMapHelp">拖曳移動 · 滾輪／雙指縮放 · 方向鍵移動</p><nav class="atlas-locations" aria-label="地圖上的地點"></nav><details class="atlas-info"></details><footer class="atlas-footer">迷霧之外，世界仍在展開。<span>劇情方位示意・非比例地圖</span></footer></div></div>`;
        document.body.appendChild(dialog);
        const canvas=dialog.querySelector('.atlas-canvas'), viewport=dialog.querySelector('.atlas-viewport');
        const info=dialog.querySelector('.atlas-info'), nav=dialog.querySelector('.atlas-locations');
        canvas.style.width=`${world.width}px`;canvas.style.height=`${world.height}px`;
        let opener,oldOverflow,oldScroll,selected,current,progress,camera={x:0,y:0,zoom:1},lastSize={width:0,height:0};
        const size=()=>({width:viewport.clientWidth,height:viewport.clientHeight});
        const defaultZoom=()=>Math.min(1.35,Math.max(1.05,viewport.clientWidth/850));
        const point=region=>({x:region.x+(region.labelOffset?.[0]||0)+world.offsetX,y:region.y+(region.labelOffset?.[1]||0)+world.offsetY-45});
        function paint(next) {
            camera=next;
            canvas.style.transform=`translate(${camera.x}px,${camera.y}px) scale(${camera.zoom})`;
            dialog.querySelector('output').textContent=`${Math.round(camera.zoom*100)}%`;
            lastSize=size();
            dialog.querySelector('[data-map-minus]').disabled=camera.zoom<=Math.min(lastSize.width/world.width,lastSize.height/world.height)+.001;
            dialog.querySelector('[data-map-plus]').disabled=camera.zoom>=world.maxZoom-.001;
        }
        function select(id,center=false,describe=false) {
            const region=visibleRegions(progress).find(r=>r.id===id);if(!region) return;
            selected=id;
            dialog.querySelectorAll('[data-region]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.region===id)));
            info.innerHTML=`<summary><span><small>${esc(region.zone)}</small><strong>${esc(region.name)}${id===current?' <i>目前章節</i>':''}</strong></span><span class="atlas-info-toggle">地點介紹 ⌄</span></summary><p>${esc(region.description)}</p>`;
            if(describe) info.open=true;
            if(center) {const {width,height}=size();paint(centerCamera(point(region),Math.max(camera.zoom,defaultZoom()),width,height));}
        }
        function zoom(factor,anchor) {
            const {width,height}=size();paint(zoomCamera(camera,camera.zoom*factor,anchor||{x:width/2,y:height/2},width,height));
        }
        function fit() {
            const {width,height}=size();paint(centerCamera({x:world.width/2,y:world.height/2},Math.min(width/world.width,height/world.height),width,height));
        }
        function locate() {
            const {width,height}=size();select(current);paint(centerCamera(point(regions.find(r=>r.id===current)),defaultZoom(),width,height));
        }
        document.addEventListener('click',event=>{
            const trigger=event.target.closest('[data-story-map]');if(!trigger) return;
            progress=getStoryProgress();current=context(trigger.dataset.chapter,trigger.dataset.node);
            const known=visibleRegions(progress);if(!known.length) return;
            if(!known.some(r=>r.id===current)) current=known.at(-1).id;
            opener=trigger;selected=current;
            canvas.innerHTML=render(progress,current);
            nav.innerHTML=known.map(r=>`<button type="button" data-region="${r.id}" aria-pressed="false">${esc(r.name)}</button>`).join('');
            dialog.querySelector('#atlasContext').textContent=`第 ${String(trigger.dataset.chapter||'main_1').split('_')[1]} 話 · 章節位置示意`;
            select(current);oldOverflow=document.documentElement.style.overflow;
            oldScroll={left:root.scrollX,top:root.scrollY,behavior:'instant'};
            document.documentElement.style.overflow='hidden';info.open=false;dialog.showModal();locate();
        });
        dialog.addEventListener('click',event=>{
            if(event.target===dialog||event.target.closest('[data-map-close]')) dialog.close();
            const region=event.target.closest('[data-region]');if(region) select(region.dataset.region,true,true);
            if(event.target.closest('[data-map-fit]')) fit();
            if(event.target.closest('[data-map-locate]')) locate();
            if(event.target.closest('[data-map-plus]')) zoom(1.3);
            if(event.target.closest('[data-map-minus]')) zoom(1/1.3);
        });
        dialog.addEventListener('keydown',event=>{
            const region=event.target.closest('g[data-region]');
            if(region&&(event.key==='Enter'||event.key===' ')){event.preventDefault();select(region.dataset.region,false,true);return;}
            if(!viewport.contains(event.target)) return;
            const movement={ArrowLeft:[70,0],ArrowRight:[-70,0],ArrowUp:[0,70],ArrowDown:[0,-70]}[event.key];
            if(movement) {event.preventDefault();const {width,height}=size();paint(panCamera(camera,...movement,width,height));}
            if(event.key==='+'||event.key==='=') {event.preventDefault();zoom(1.3);}
            if(event.key==='-') {event.preventDefault();zoom(1/1.3);}
            if(event.key==='0') {event.preventDefault();fit();}
            if(event.key==='Home') {event.preventDefault();locate();}
        });
        const pointers=new Map();let moved=false,pinch=null,pressedRegion=null;
        const local=event=>{const rect=viewport.getBoundingClientRect();return {x:event.clientX-rect.left-viewport.clientLeft,y:event.clientY-rect.top-viewport.clientTop};};
        function startPinch() {
            const [a,b]=[...pointers.values()];
            pinch={camera:{...camera},distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),center:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
            moved=true;
        }
        viewport.addEventListener('pointerdown',event=>{
            if(event.button!==0||pointers.size>=2) return;
            event.preventDefault();
            if(!pointers.size) {moved=false;pressedRegion=event.target.closest('[data-region]')?.dataset.region;viewport.focus({preventScroll:true});}
            const position=local(event);pointers.set(event.pointerId,{...position,startX:position.x,startY:position.y});
            viewport.setPointerCapture(event.pointerId);viewport.classList.add('is-dragging');
            if(pointers.size===2) startPinch();
        });
        viewport.addEventListener('pointermove',event=>{
            const previous=pointers.get(event.pointerId);if(!previous) return;
            const position=local(event);pointers.set(event.pointerId,{...previous,...position});
            const {width,height}=size();
            if(pointers.size===2) {
                const [a,b]=[...pointers.values()],center={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
                const scaled=zoomCamera(pinch.camera,pinch.camera.zoom*Math.hypot(a.x-b.x,a.y-b.y)/pinch.distance,pinch.center,width,height);
                paint(panCamera(scaled,center.x-pinch.center.x,center.y-pinch.center.y,width,height));
            } else {
                if(Math.hypot(position.x-previous.startX,position.y-previous.startY)>5) moved=true;
                if(moved) paint(panCamera(camera,position.x-previous.x,position.y-previous.y,width,height));
            }
        });
        function finishPointer(event) {
            if(!pointers.has(event.pointerId)) return;
            pointers.delete(event.pointerId);
            if(viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
            if(!pointers.size) {
                viewport.classList.remove('is-dragging');
                if(!moved&&event.type==='pointerup'&&pressedRegion) select(pressedRegion,false,true);
                pinch=null;pressedRegion=null;
            } else {pinch=null;moved=true;}
        }
        viewport.addEventListener('pointerup',finishPointer);
        viewport.addEventListener('pointercancel',finishPointer);
        viewport.addEventListener('lostpointercapture',finishPointer);
        // Pointer taps are selected above; a completed drag must never become a location click.
        viewport.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();});
        viewport.addEventListener('focusin',event=>{const region=event.target.closest('g[data-region]');if(region) select(region.dataset.region,true);});
        viewport.addEventListener('dblclick',event=>{event.preventDefault();zoom(1.5,local(event));});
        viewport.addEventListener('wheel',event=>{event.preventDefault();zoom(Math.exp(-Math.max(-100,Math.min(100,event.deltaY))*.002),local(event));},{passive:false});
        if(typeof ResizeObserver!=='undefined') new ResizeObserver(()=>{
            if(!dialog.open) return;
            const {width,height}=size();if(width===lastSize.width&&height===lastSize.height) return;
            const center={x:(lastSize.width/2-camera.x)/camera.zoom,y:(lastSize.height/2-camera.y)/camera.zoom};
            paint(centerCamera(center,camera.zoom,width,height));
        }).observe(viewport);
        dialog.addEventListener('close',()=>{pointers.clear();pinch=null;viewport.classList.remove('is-dragging');document.documentElement.style.overflow=oldOverflow;opener?.focus({preventScroll:true});root.scrollTo(oldScroll);});
    }
    const api={regions,context,visibleRegions,render,mount,world,limitCamera,centerCamera,zoomCamera,panCamera,geography:{roadNodes,roadEdges,roadShape,waterDistance}};
    if(typeof module!=='undefined'&&module.exports) module.exports=api;
    root.ChronicleMap=api;
    if(typeof document!=='undefined') document.addEventListener('DOMContentLoaded',mount,{once:true});
})(typeof window!=='undefined'?window:globalThis);
