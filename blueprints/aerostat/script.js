import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Тексты описаний, характеристики и координаты камеры для узлов
const NODES_DATA = {
    all: {
        title: "Общий вид конструкции",
        desc: "Кольцевой корпус с внутренним воздушным туннелем, хвостовым килем и несущим тросом длиной 80 метров. Все узлы связаны в единую механическую цепь.",
        spec: "Кликай по цифрам на чертеже для изучения деталей.",
        camPos: [11, 3.5, 13],
        target: [0, 1.5, 0]
    },
    balloon: {
        title: "I. Тороидальный баллон и турбина",
        desc: "Секционный газовый корпус с аэродинамическим профилем. Внутри установлена многолопастная турбина, а сверху закреплён киль-стабилизатор для ориентации по ветру.",
        spec: "Ширина: 2.5–3 м • Длина: 4.5–5 м",
        camPos: [5.5, 7.5, 6.5],
        target: [0, 6.5, 0]
    },
    jumper: {
        title: "II. Моторизованный жумар",
        desc: "Подъёмное устройство с электромотором, роликовым захватом троса, поперечной рукоятью-рулём и страховочным крюком для человека.",
        spec: "Скорость подъёма: 5–6 м/с • Время на 80 м: 10–15 сек",
        camPos: [3.2, 2.0, 3.8],
        target: [0, 1.5, 0]
    },
    release: {
        title: "III. Пружина-отбойник и замок сброса",
        desc: "Узел схождения четырёх несущих строп. Толстая демпферная пружина гасит рывки ветра, а замок сброса позволяет экстренно отсоединить баллон.",
        spec: "Амортизация рывков + аварийное расцепление",
        camPos: [3.0, 4.1, 3.5],
        target: [0, 3.8, 0]
    },
    base: {
        title: "IV. Наземная лебёдка и грунтовые якоря",
        desc: "Катушка лебёдки с мотором, баллон с газом и манометрами. Платформа фиксируется в земле четырьмя винтовыми грунтовыми якорями (шурупами).",
        spec: "4 винтовых якоря по периметру основания",
        camPos: [4.8, -2.5, 5.5],
        target: [0, -4.5, 0]
    }
};

// Инициализация 3D-мира, камеры, рендерера и вращения мышью
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(...NODES_DATA.all.camPos);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.target.set(...NODES_DATA.all.target);

// Цвета пергамента, сепии и функция чернильной обводки граней
const inkLineMat = new THREE.LineBasicMaterial({ color: 0x3b2613, transparent: true, opacity: 0.85 });
const boldInkMat = new THREE.LineBasicMaterial({ color: 0x241508 });

const parchmentFillMat = new THREE.MeshBasicMaterial({
    color: 0xe8d7ba,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
});

const darkSepiaMat = new THREE.MeshBasicMaterial({
    color: 0x6e4724,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
});

// Создаёт 3D-деталь с заливкой и контуром пером
function createSketchMesh(geometry, fillMat = parchmentFillMat, lineMat = inkLineMat, edgeThreshold = 15) {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geometry, fillMat);
    const edges = new THREE.EdgesGeometry(geometry, edgeThreshold);
    const line = new THREE.LineSegments(edges, lineMat);
    group.add(mesh);
    group.add(line);
    return group;
}

const rootGroup = new THREE.Group();
scene.add(rootGroup);

// Тороидальный баллон, секционные швы, турбина и хвостовой киль
const balloonGroup = new THREE.Group();
balloonGroup.position.set(0, 6.5, 0);
balloonGroup.rotation.z = -0.15;
rootGroup.add(balloonGroup);

// Профиль кольцевого корпуса
const points = [];
const length = 4.4;
const innerR = 1.05;
const outerR = 1.85;
for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    const r = (innerR + outerR) / 2 + Math.cos(t) * ((outerR - innerR) / 2);
    const y = Math.sin(t) * (length / 2);
    points.push(new THREE.Vector2(r, y));
}
const latheGeo = new THREE.LatheGeometry(points, 28);
latheGeo.rotateZ(Math.PI / 2);
balloonGroup.add(createSketchMesh(latheGeo, parchmentFillMat, inkLineMat, 12));

// Поперечные швы секций баллона
[-1.3, -0.45, 0.45, 1.3].forEach(xPos => {
    const rNorm = Math.sqrt(Math.max(0, 1 - Math.pow(xPos / 2.2, 2)));
    const ringR = 1.45 + rNorm * 0.41;
    const ringGeo = new THREE.TorusGeometry(ringR, 0.025, 8, 36);
    ringGeo.rotateY(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, darkSepiaMat);
    ring.position.x = xPos;
    balloonGroup.add(ring);
});

// Внутренняя ветротурбина (ось и 5 лопастей)
const turbineGroup = new THREE.Group();
balloonGroup.add(turbineGroup);

const hubGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.2, 16);
hubGeo.rotateZ(Math.PI / 2);
turbineGroup.add(createSketchMesh(hubGeo, darkSepiaMat, boldInkMat));

const bladeGeo = new THREE.BoxGeometry(0.06, 0.85, 0.22);
for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const blade = createSketchMesh(bladeGeo, parchmentFillMat, boldInkMat);
    blade.position.set(0, Math.cos(angle) * 0.55, Math.sin(angle) * 0.55);
    blade.rotation.x = angle;
    blade.rotation.y = 0.4;
    turbineGroup.add(blade);
}

// Хвостовой киль-стабилизатор сверху
const finShape = new THREE.Shape();
finShape.moveTo(0, 0);
finShape.lineTo(1.4, 1.3);
finShape.lineTo(1.8, 1.3);
finShape.lineTo(1.5, 0);
finShape.closePath();

const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.08, bevelEnabled: false });
const fin = createSketchMesh(finGeo, parchmentFillMat, boldInkMat);
fin.position.set(0.5, 1.35, -0.04);
balloonGroup.add(fin);

// 4 несущие стропы, замок сброса и толстая пружина-отбойник
const releasePos = new THREE.Vector3(0, 3.8, 0);

const bridlePoints = [
    new THREE.Vector3(-1.1, 5.2, 0.8),
    new THREE.Vector3(-1.1, 5.2, -0.8),
    new THREE.Vector3(1.1, 5.0, 0.8),
    new THREE.Vector3(1.1, 5.0, -0.8)
];
bridlePoints.forEach(pt => {
    const lineGeo = new THREE.BufferGeometry().setFromPoints([pt, releasePos]);
    rootGroup.add(new THREE.Line(lineGeo, boldInkMat));
});

const releaseGroup = new THREE.Group();
releaseGroup.position.copy(releasePos);
rootGroup.add(releaseGroup);

// Корпус замка сброса
const lockGeo = new THREE.BoxGeometry(0.32, 0.35, 0.24);
const lockMesh = createSketchMesh(lockGeo, darkSepiaMat, boldInkMat);
lockMesh.position.y = 0.25;
releaseGroup.add(lockMesh);

// Спираль пружины-отбойника
const springPoints = [];
for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const angle = t * Math.PI * 10;
    springPoints.push(new THREE.Vector3(Math.cos(angle) * 0.14, -t * 0.55, Math.sin(angle) * 0.14));
}
const springCurve = new THREE.CatmullRomCurve3(springPoints);
const springGeo = new THREE.TubeGeometry(springCurve, 48, 0.025, 8, false);
releaseGroup.add(createSketchMesh(springGeo, darkSepiaMat, boldInkMat));

// Основной несущий трос (80 метров в масштабе чертежа)
const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.25, 0),
    new THREE.Vector3(-0.08, 1.5, 0.05),
    new THREE.Vector3(-0.05, -1.5, 0.03),
    new THREE.Vector3(0, -4.3, 0)
]);
const cableGeo = new THREE.TubeGeometry(cableCurve, 32, 0.025, 8, false);
rootGroup.add(new THREE.Mesh(cableGeo, darkSepiaMat));

// Моторизованный жумар с электромотором, рукоятью-рулём и крюком
const jumperGroup = new THREE.Group();
jumperGroup.position.set(-0.08, 1.5, 0.05);
rootGroup.add(jumperGroup);

// Цилиндр электромотора
const motorBodyGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.55, 16);
const motorBody = createSketchMesh(motorBodyGeo, parchmentFillMat, boldInkMat);
motorBody.position.x = 0.18;
jumperGroup.add(motorBody);

// Зажимной механизм на тросе
const clampGeo = new THREE.BoxGeometry(0.22, 0.65, 0.22);
jumperGroup.add(createSketchMesh(clampGeo, darkSepiaMat, boldInkMat));

// Поперечная рукоять-руль
const handleGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 12);
handleGeo.rotateX(Math.PI / 2);
const handle = createSketchMesh(handleGeo, darkSepiaMat, boldInkMat);
handle.position.set(0.25, 0.05, 0);
jumperGroup.add(handle);

// Страховочный крюк снизу
const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, -0.32, 0),
    new THREE.Vector3(0.05, -0.55, 0),
    new THREE.Vector3(0.22, -0.62, 0),
    new THREE.Vector3(0.25, -0.48, 0)
]);
const hookGeo = new THREE.TubeGeometry(hookCurve, 16, 0.025, 8, false);
jumperGroup.add(new THREE.Mesh(hookGeo, darkSepiaMat));

// Наземная платформа, катушка лебёдки, газовый баллон и 4 якоря
const baseGroup = new THREE.Group();
baseGroup.position.set(0, -4.6, 0);
rootGroup.add(baseGroup);

// Платформа
const platGeo = new THREE.BoxGeometry(2.4, 0.18, 1.8);
baseGroup.add(createSketchMesh(platGeo, parchmentFillMat, boldInkMat));

// Катушка лебёдки
const drumGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.7, 20);
drumGeo.rotateZ(Math.PI / 2);
const drum = createSketchMesh(drumGeo, parchmentFillMat, boldInkMat);
drum.position.set(0, 0.42, 0);
baseGroup.add(drum);

// Баллон с газом
const tankGeo = new THREE.CapsuleGeometry(0.18, 0.75, 8, 16);
tankGeo.rotateZ(Math.PI / 2);
const tank = createSketchMesh(tankGeo, parchmentFillMat, inkLineMat);
tank.position.set(-0.4, 0.25, 0.55);
baseGroup.add(tank);

// 4 винтовых грунтовых якоря (шурупа) по углам
const anchorCoords = [
    [-1.05, -0.35, 0.75],
    [1.05, -0.35, 0.75],
    [-1.05, -0.35, -0.75],
    [1.05, -0.35, -0.75]
];
anchorCoords.forEach(([ax, ay, az]) => {
    const screwGeo = new THREE.ConeGeometry(0.12, 0.75, 8);
    screwGeo.rotateX(Math.PI);
    const screw = createSketchMesh(screwGeo, darkSepiaMat, boldInkMat);
    screw.position.set(ax, ay, az);
    baseGroup.add(screw);
});

// Координатная сетка земли
const groundGrid = new THREE.GridHelper(8, 16, 0x4a2e16, 0x8b5a2b);
groundGrid.position.y = -4.7;
groundGrid.material.transparent = true;
groundGrid.material.opacity = 0.25;
rootGroup.add(groundGrid);

// Интерактивные выноски (I, II, III, IV) и логика переключения узлов
const hotspotsConfig = [
    { id: 'balloon', label: 'I', pos: new THREE.Vector3(0, 7.6, 1.5) },
    { id: 'release', label: 'III', pos: new THREE.Vector3(0.4, 3.8, 0.3) },
    { id: 'jumper', label: 'II', pos: new THREE.Vector3(0.5, 1.5, 0.3) },
    { id: 'base', label: 'IV', pos: new THREE.Vector3(1.1, -4.2, 0.8) }
];

const hotspotsLayer = document.getElementById('hotspots-layer');
const hotspotElements = hotspotsConfig.map(item => {
    const el = document.createElement('div');
    el.className = 'hotspot';
    el.textContent = item.label;
    el.addEventListener('click', () => focusNode(item.id));
    hotspotsLayer.appendChild(el);
    return { ...item, el };
});

document.querySelectorAll('.controls button').forEach(btn => {
    btn.addEventListener('click', () => focusNode(btn.dataset.node));
});

let targetCamPos = null;
let targetLookAt = null;

// Сворачивание и разворачивание карточки по клику на её заголовок
const infoPanel = document.getElementById('info-panel');
document.getElementById('panel-toggle').addEventListener('click', () => {
    infoPanel.classList.toggle('collapsed');
});

// Функция наведения камеры и обновления карточки описания
function focusNode(nodeKey) {
    const data = NODES_DATA[nodeKey];
    if (!data) return;

    document.getElementById('node-title').textContent = data.title;
    document.getElementById('node-desc').textContent = data.desc;
    document.getElementById('node-spec').textContent = data.spec;

    // На общем виде сворачиваем карточку, а на отдельных узлах — раскрываем
    if (nodeKey === 'all') {
        infoPanel.classList.add('collapsed');
    } else {
        infoPanel.classList.remove('collapsed');
    }

    document.querySelectorAll('.controls button').forEach(b => {
        b.classList.toggle('active', b.dataset.node === nodeKey);
    });

    hotspotElements.forEach(h => {
        h.el.classList.toggle('active', h.id === nodeKey);
    });

    targetCamPos = new THREE.Vector3(...data.camPos);
    targetLookAt = new THREE.Vector3(...data.target);
}

// Главный цикл отрисовки, движение деталей и проекция 2D-меток
function animate() {
    requestAnimationFrame(animate);

    // Вращение лопастей турбины
    turbineGroup.rotation.x += 0.04;

    // Плавное покачивание аэростата на ветру
    const time = Date.now() * 0.001;
    balloonGroup.position.y = 6.5 + Math.sin(time * 1.5) * 0.08;

    // Плавный подлёт камеры к выбранному узлу
    if (targetCamPos && targetLookAt) {
        camera.position.lerp(targetCamPos, 0.06);
        controls.target.lerp(targetLookAt, 0.06);
        if (camera.position.distanceTo(targetCamPos) < 0.05) {
            targetCamPos = null;
            targetLookAt = null;
        }
    }

    controls.update();

    // Синхронизация координат круглых меток с 3D-сценой
    hotspotElements.forEach(item => {
        const projected = item.pos.clone().project(camera);
        const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-(projected.y * 0.5) + 0.5) * window.innerHeight;
        item.el.style.left = `${x}px`;
        item.el.style.top = `${y}px`;
        item.el.style.display = projected.z > 1 ? 'none' : 'flex';
    });

    renderer.render(scene, camera);
}

animate();

// Пересчёт пропорций при изменении размера окна браузера
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
