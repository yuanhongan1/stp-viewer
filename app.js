import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';

const $ = (id) => document.getElementById(id);
const fileInput = $('fileInput');
const host = $('canvasHost');
let renderer, scene, camera, controls, modelRoot, wireframe = false, alternate = false;

function initViewer(){
  if(renderer) return;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x111b23);
  camera = new THREE.PerspectiveCamera(42,1,0.01,1e8); camera.position.set(160,130,160);
  renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2)); renderer.setSize(host.clientWidth,host.clientHeight); renderer.outputColorSpace=THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xddeeff,0x35414a,2.0));
  const key=new THREE.DirectionalLight(0xffffff,2.2); key.position.set(150,220,180); scene.add(key);
  const fill=new THREE.DirectionalLight(0x8db9d0,0.8); fill.position.set(-160,80,-100); scene.add(fill);
  controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.dampingFactor=.075; controls.screenSpacePanning=true;
  const grid=new THREE.GridHelper(400,20,0x38505c,0x263943); grid.position.y=-.02; scene.add(grid);
  const axes=new THREE.AxesHelper(45); axes.position.set(-100,-.01,-100); scene.add(axes);
  const resize=()=>{if(!renderer)return;const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};
  new ResizeObserver(resize).observe(host);
  const animate=()=>{requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}; animate();
}
function showLoading(title,detail){$('loadingTitle').textContent=title;$('loadingDetail').textContent=detail;$('loading').hidden=false;$('errorBox').hidden=true;}
function hideLoading(){$('loading').hidden=true;}
function fail(message){hideLoading();$('errorBox').textContent=message;$('errorBox').hidden=false;}
function clearModel(){if(modelRoot){scene.remove(modelRoot);modelRoot.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of (Array.isArray(o.material)?o.material:[o.material]))m.dispose();}});modelRoot=null;} $('viewerTools').hidden=true;$('gestureTip').hidden=true;$('fileBar').hidden=true;$('emptyState').hidden=false;$('errorBox').hidden=true;}
function fitModel(root){const box=new THREE.Box3().setFromObject(root);if(box.isEmpty())return;const size=box.getSize(new THREE.Vector3());const center=box.getCenter(new THREE.Vector3());root.position.sub(center);const maxDim=Math.max(size.x,size.y,size.z)||1;const fov=camera.fov*Math.PI/180;let dist=Math.abs(maxDim/2/Math.tan(fov/2))*1.65;camera.position.set(dist,dist*.78,dist);camera.near=Math.max(maxDim/10000,.001);camera.far=maxDim*100;camera.updateProjectionMatrix();controls.target.set(0,0,0);controls.minDistance=maxDim*.005;controls.maxDistance=maxDim*100;controls.update();}
function buildGeometry(mesh){
  const geom=new THREE.BufferGeometry();
  const pos=mesh.attributes?.position?.array || mesh.positions;
  if(!pos) return null;
  geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  const normal=mesh.attributes?.normal?.array || mesh.normals;
  if(normal) geom.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3)); else geom.computeVertexNormals();
  const idx=mesh.index?.array || mesh.indices;
  if(idx) geom.setIndex(idx);
  geom.computeBoundingSphere();
  let color=0xb9c7ce;
  if(mesh.color && Array.isArray(mesh.color)){color=new THREE.Color(mesh.color[0],mesh.color[1],mesh.color[2]);}
  const mat=new THREE.MeshStandardMaterial({color,metalness:.28,roughness:.48,side:THREE.DoubleSide,wireframe});
  const object = new THREE.Mesh(geom,mat);
  if (mesh.name) object.name = mesh.name;
  return object;
}
function addMeshTree(node,meshes,parent){
  if(!node)return;
  // occt-import-js exposes mesh indices on each hierarchy node as node.meshes.
  if(Number.isInteger(node.mesh)){const m=buildGeometry(meshes[node.mesh]);if(m)parent.add(m);}
  if(Array.isArray(node.meshes)){for(const i of node.meshes){const m=buildGeometry(meshes[i]);if(m)parent.add(m);}}
  if(Array.isArray(node.children)){for(const child of node.children){const group=new THREE.Group();group.name=child.name||'';parent.add(group);addMeshTree(child,meshes,group);}}
}
async function openFile(file){
  const ext=file.name.toLowerCase().split('.').pop();if(!['stp','step'].includes(ext)){fail('文件格式不正确，请选择 .stp 或 .step 文件。');return;}
  if(file.size>150*1024*1024){fail('当前版本建议单个文件不超过 150MB；该文件较大，可能超出 iPhone 浏览器内存承受范围。');return;}
  initViewer();clearModel();showLoading('正在解析 STEP 文件…',`${(file.size/1024/1024).toFixed(1)} MB · 首次加载需要初始化解析引擎`);
  try{
    if(typeof window.occtimportjs!=='function') throw new Error('STEP解析组件未能加载。请检查网络连接后刷新页面重试。');
    const occt=await window.occtimportjs();
    $('loadingDetail').textContent='正在转换三维几何数据，请勿关闭页面';
    const buffer=new Uint8Array(await file.arrayBuffer());
    const result=occt.ReadStepFile(buffer,{linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',linearDeflection:0.001,angularDeflection:0.5});
    if(!result || !result.success) throw new Error('无法解析该 STEP 文件。文件可能损坏，或包含当前解析器不支持的几何数据。');
    modelRoot=new THREE.Group();
    if(result.root) addMeshTree(result.root,result.meshes||[],modelRoot);
    if(modelRoot.children.length===0 && Array.isArray(result.meshes)){for(const mesh of result.meshes){const obj=buildGeometry(mesh);if(obj)modelRoot.add(obj);}}
    if(modelRoot.children.length===0) throw new Error('文件已读取，但没有找到可显示的三角网格。');
    scene.add(modelRoot);fitModel(modelRoot);
    $('emptyState').hidden=true;$('viewerTools').hidden=false;$('gestureTip').hidden=false;$('fileBar').hidden=false;
    const meshCount=countMeshes(modelRoot);
    let triangleCount=0; modelRoot.traverse(o=>{if(o.isMesh){triangleCount += o.geometry.index ? o.geometry.index.count/3 : o.geometry.attributes.position.count/3;}});
    $('fileName').textContent=file.name;$('fileMeta').textContent=`${(file.size/1024/1024).toFixed(2)} MB · ${meshCount} 个网格 · ${Math.round(triangleCount).toLocaleString()} 个三角面`;
    hideLoading();
  }catch(err){clearModel();fail(err?.message||'导入失败，请尝试其他 STEP 文件。');}
}
function countMeshes(root){let n=0;root.traverse(o=>{if(o.isMesh)n++;});return n;}
$('openBtn').addEventListener('click',()=>fileInput.click());$('emptyOpenBtn').addEventListener('click',()=>fileInput.click());
fileInput.addEventListener('change',e=>{const f=e.target.files?.[0];if(f)openFile(f);e.target.value='';});
$('closeBtn').addEventListener('click',clearModel);
document.querySelectorAll('[data-action]').forEach(btn=>btn.addEventListener('click',()=>{
  if(!modelRoot)return;const action=btn.dataset.action;
  if(action==='home')fitModel(modelRoot);
  if(action==='wire'){wireframe=!wireframe;modelRoot.traverse(o=>{if(o.isMesh)o.material.wireframe=wireframe;});btn.classList.toggle('active',wireframe);}
  if(action==='color'){alternate=!alternate;modelRoot.traverse(o=>{if(o.isMesh)o.material.color.set(alternate?0x55c8ba:0xb9c7ce);});}
}));
if('serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
