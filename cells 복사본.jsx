// React, THREE.js는 CDN을 통해 글로벌로 로드됨
const { useEffect, useRef, useState } = React;

function CuteCells64Grid() {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const cellsRef = useRef([]);
  const [cellsList, setCellsList] = useState([]);
  const [exportStatus, setExportStatus] = useState('');
  const [cellScreenPositions, setCellScreenPositions] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null); // 선택된 세포 정보
  
  // 2D 뷰를 위한 상태
  const cameraTargetRef = useRef({ x: 0, y: 0, z: 80 }); // 카메라 타겟 위치
  const isMouseDownRef = useRef(false); // 마우스 버튼이 눌렸는지 추적
  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1d2e);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    
    // 화면 크기에 따라 카메라 거리 자동 조정 (8x8 그리드용)
    const calculateCameraDistance = () => {
      const aspectRatio = window.innerWidth / window.innerHeight;
      
      if (aspectRatio < 1) {
        return 110; // 세로 모드
      } else if (aspectRatio < 1.5) {
        return 95; // 좁은 화면
      } else {
        return 80; // 일반 화면
      }
    };

    // 화면 크기에 따른 세포 크기 계산
    const calculateCellScale = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const minDimension = Math.min(width, height);
      
      // 기준: 1920x1080 화면에서 scale 1.0
      // 작은 화면일수록 세포를 작게, 큰 화면일수록 크게
      if (minDimension < 480) {
        return 0.6; // 매우 작은 화면 (모바일 세로)
      } else if (minDimension < 768) {
        return 0.8; // 작은 화면 (모바일 가로, 작은 태블릿)
      } else if (minDimension < 1024) {
        return 1.0; // 중간 화면 (태블릿)
      } else if (minDimension < 1440) {
        return 1.2; // 일반 화면 (노트북, 데스크톱)
      } else {
        return 1.5; // 큰 화면 (큰 모니터, 4K)
      }
    };
    
    camera.position.set(0, 0, calculateCameraDistance());
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;
    
    // 초기 카메라 타겟 위치 설정
    cameraTargetRef.current = {
      x: 0,
      y: 0,
      z: calculateCameraDistance()
    };

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    
    if (!renderer.domElement) {
      console.error('Renderer failed to create');
      return;
    }
    
    containerRef.current.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight1.position.set(5, 5, 10);
    scene.add(directionalLight1);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
    directionalLight2.position.set(-5, -5, 5);
    scene.add(directionalLight2);

    const cells = [];
    const cellInfo = [];

    // 격자 설정: 8x8 = 64개
    const gridCols = 8;
    const gridRows = 8;
    const cellSpacing = 9;
    const startX = -(gridCols - 1) * cellSpacing / 2;
    const startY = (gridRows - 1) * cellSpacing / 2;
    
    // 격자 범위 (약간의 여유 추가)
    const GRID_BOUNDS = {
      minX: startX - cellSpacing * 0.5,
      maxX: -startX + cellSpacing * 0.5,
      minY: -startY - cellSpacing * 0.5,
      maxY: startY + cellSpacing * 0.5
    };

    // 64가지 실제 세포 디자인
    const createCell1 = () => { // 적혈구 - 단순한 빨간 도넛 🩸
      const cell = new THREE.Group();

      // 밝은 빨강 도넛 (하나의 통합된 형태)
      const body = new THREE.Mesh(
        new THREE.TorusGeometry(1.3, 0.6, 20, 40),
        new THREE.MeshPhongMaterial({
          color: 0xff4444,
          shininess: 100,
          emissive: 0xff2222,
          emissiveIntensity: 0.5
        })
      );
      body.rotation.x = Math.PI / 2;
      cell.add(body);

      return cell;
    };

    const createCell2 = () => { // 호중구 - 핑크 별사탕 ⭐
      const cell = new THREE.Group();

      // 중심 공 (불투명)
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.8, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xff88cc,
          shininess: 100,
          emissive: 0xff66aa,
          emissiveIntensity: 0.6
        })
      );
      cell.add(body);

      // 4개의 가시 (정사면체 형태로 3D 공간에 대칭 배치)
      const tetrahedronDirections = [
        [1, 1, 1],
        [1, -1, -1],
        [-1, 1, -1],
        [-1, -1, 1]
      ];

      tetrahedronDirections.forEach(dir => {
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.3, 1.0, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffaadd,
            emissive: 0xff88bb,
            emissiveIntensity: 0.5,
            shininess: 100
          })
        );

        // 방향 벡터 정규화
        const length = Math.sqrt(dir[0]*dir[0] + dir[1]*dir[1] + dir[2]*dir[2]);
        const normalized = [dir[0]/length, dir[1]/length, dir[2]/length];

        // 가시의 중심을 구 표면에서 가시 길이의 절반만큼 바깥에 위치
        const spikeLength = 1.0;
        const sphereRadius = 0.8;
        const spikeCenter = sphereRadius + spikeLength / 2;

        spike.position.set(
          normalized[0] * spikeCenter,
          normalized[1] * spikeCenter,
          normalized[2] * spikeCenter
        );

        // 가시가 중심에서 바깥을 향하도록 회전
        // Cone은 기본적으로 +Y 방향을 향함
        const up = new THREE.Vector3(0, 1, 0);
        const target = new THREE.Vector3(normalized[0], normalized[1], normalized[2]);
        const quaternion = new THREE.Quaternion();
        quaternion.setFromUnitVectors(up, target);
        spike.setRotationFromQuaternion(quaternion);

        cell.add(spike);
      });

      return cell;
    };

    const createCell3 = () => { // 림프구 - 빛나는 보라공 💜
      const cell = new THREE.Group();

      // 단순한 빛나는 공
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0x8866ff,
          shininess: 100,
          emissive: 0x6644ff,
          emissiveIntensity: 0.8
        })
      );
      cell.add(body);

      return cell;
    };

    const createCell4 = () => { // 단핵구 - 민트 타원 💚
      const cell = new THREE.Group();

      // 콩팥 모양 (타원)
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0x66ddbb,
          shininess: 100,
          emissive: 0x44ccaa,
          emissiveIntensity: 0.6
        })
      );
      body.scale.set(1.4, 0.9, 1.0); // 타원형
      cell.add(body);

      return cell;
    };

    const createCell5 = () => { // 호산구 - 코랄 땅콩 🥜
      const cell = new THREE.Group();

      // 땅콩 모양 (capsule)
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.6, 1.0, 24),
        new THREE.MeshPhongMaterial({
          color: 0xff8877,
          shininess: 100,
          emissive: 0xff6655,
          emissiveIntensity: 0.6
        })
      );
      body.rotation.z = Math.PI / 2; // 가로로 눕힘
      cell.add(body);

      // 양쪽 끝 구형
      const cap1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xff8877,
          shininess: 100,
          emissive: 0xff6655,
          emissiveIntensity: 0.6
        })
      );
      cap1.position.set(-0.5, 0, 0);
      cell.add(cap1);

      const cap2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xff8877,
          shininess: 100,
          emissive: 0xff6655,
          emissiveIntensity: 0.6
        })
      );
      cap2.position.set(0.5, 0, 0);
      cell.add(cap2);

      return cell;
    };

    const createCell6 = () => { // 호염기구 - 보라 꽃 🌸
      const cell = new THREE.Group();

      // 중심 공
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0x9966ff,
          shininess: 100,
          emissive: 0x7744dd,
          emissiveIntensity: 0.7
        })
      );
      cell.add(center);

      // 꽃잎처럼 배치된 4개의 과립
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2;
        const petal = new THREE.Mesh(
          new THREE.SphereGeometry(0.5, 20, 20),
          new THREE.MeshPhongMaterial({
            color: 0xaa77ff,
            shininess: 100,
            emissive: 0x8855dd,
            emissiveIntensity: 0.6
          })
        );
        petal.position.set(
          Math.cos(angle) * 0.9,
          0,
          Math.sin(angle) * 0.9
        );
        cell.add(petal);
      }

      return cell;
    };

    const createCell7 = () => { // 혈소판 - 작은 오렌지 쿠키 🍪
      const cell = new THREE.Group();

      // 작고 납작한 타원형 (핵 없음)
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xffaa66,
          shininess: 90,
          emissive: 0xff8844,
          emissiveIntensity: 0.5
        })
      );
      body.scale.set(1.2, 0.4, 1.0); // 납작한 타원
      cell.add(body);

      return cell;
    };

    const createCell8 = () => { // 대식세포 - 베이지 불가사리 ⭐
      const cell = new THREE.Group();

      // 중심 공
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xffcc88,
          shininess: 100,
          emissive: 0xffbb66,
          emissiveIntensity: 0.6
        })
      );
      cell.add(body);

      // 4개의 위족 (정사면체 형태로 배치)
      const directions = [
        [1, 1, 1],
        [1, -1, -1],
        [-1, 1, -1],
        [-1, -1, 1]
      ];

      directions.forEach(dir => {
        const arm = new THREE.Mesh(
          new THREE.ConeGeometry(0.35, 1.2, 12),
          new THREE.MeshPhongMaterial({
            color: 0xffddaa,
            emissive: 0xffcc88,
            emissiveIntensity: 0.5,
            shininess: 100
          })
        );

        // 방향 벡터 정규화
        const length = Math.sqrt(dir[0]*dir[0] + dir[1]*dir[1] + dir[2]*dir[2]);
        const normalized = [dir[0]/length, dir[1]/length, dir[2]/length];

        // 위족 위치 계산 (구 표면에서 시작)
        const armLength = 1.2;
        const sphereRadius = 0.9;
        const armCenter = sphereRadius + armLength / 2;

        arm.position.set(
          normalized[0] * armCenter,
          normalized[1] * armCenter,
          normalized[2] * armCenter
        );

        // 회전 설정
        const up = new THREE.Vector3(0, 1, 0);
        const target = new THREE.Vector3(normalized[0], normalized[1], normalized[2]);
        const quaternion = new THREE.Quaternion();
        quaternion.setFromUnitVectors(up, target);
        arm.setRotationFromQuaternion(quaternion);

        cell.add(arm);
      });

      return cell;
    };

    const createCell9 = () => { // 비만세포 - 보라 포도송이 🍇
      const cell = new THREE.Group();

      // 중심 공
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xaa66dd,
          shininess: 100,
          emissive: 0x8844bb,
          emissiveIntensity: 0.6
        })
      );
      cell.add(center);

      // 6개의 과립 (정팔면체 형태로 배치)
      const octahedronDirections = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1]
      ];

      octahedronDirections.forEach(dir => {
        const granule = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 20, 20),
          new THREE.MeshPhongMaterial({
            color: 0x9955cc,
            shininess: 100,
            emissive: 0x7733aa,
            emissiveIntensity: 0.5
          })
        );

        // 과립을 중심 구 표면에 붙여서 배치
        const centerRadius = 0.7;
        const granuleRadius = 0.45;
        const distance = centerRadius + granuleRadius;

        granule.position.set(dir[0] * distance, dir[1] * distance, dir[2] * distance);
        cell.add(granule);
      });

      return cell;
    };

    const createCell10 = () => { // 수지상세포 - 노란 불가사리 ⭐
      const cell = new THREE.Group();

      // 중심 공
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.8, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xffdd88,
          shininess: 100,
          emissive: 0xffcc66,
          emissiveIntensity: 0.6
        })
      );
      cell.add(body);

      // 6개의 가지 (정팔면체 형태로 배치)
      const directions = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1]
      ];

      directions.forEach(dir => {
        const branch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.15, 1.3, 12),
          new THREE.MeshPhongMaterial({
            color: 0xffcc77,
            shininess: 100,
            emissive: 0xffbb55,
            emissiveIntensity: 0.5
          })
        );

        // 가지 위치 계산 (구 표면에서 시작)
        const branchLength = 1.3;
        const sphereRadius = 0.8;
        const branchCenter = sphereRadius + branchLength / 2;

        branch.position.set(
          dir[0] * branchCenter,
          dir[1] * branchCenter,
          dir[2] * branchCenter
        );

        // 회전 설정 (실린더는 기본적으로 Y축 방향)
        const up = new THREE.Vector3(0, 1, 0);
        const target = new THREE.Vector3(dir[0], dir[1], dir[2]);
        const quaternion = new THREE.Quaternion();
        quaternion.setFromUnitVectors(up, target);
        branch.setRotationFromQuaternion(quaternion);

        cell.add(branch);
      });

      return cell;
    };

    const createCell11 = () => { // T세포 - 청록 다이아몬드 💎
      const cell = new THREE.Group();

      // 다이아몬드 모양 (위아래로 뾰족한 이중 피라미드)
      const topPyramid = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 1.2, 4),
        new THREE.MeshPhongMaterial({
          color: 0x44dddd,
          shininess: 100,
          emissive: 0x22cccc,
          emissiveIntensity: 0.6
        })
      );
      topPyramid.position.y = 0.6;
      cell.add(topPyramid);

      const bottomPyramid = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 1.2, 4),
        new THREE.MeshPhongMaterial({
          color: 0x44dddd,
          shininess: 100,
          emissive: 0x22cccc,
          emissiveIntensity: 0.6
        })
      );
      bottomPyramid.position.y = -0.6;
      bottomPyramid.rotation.z = Math.PI;
      cell.add(bottomPyramid);

      return cell;
    };

    const createCell12 = () => { // B세포 - 라임 큐브 🟩
      const cell = new THREE.Group();

      // 둥근 큐브 (BoxGeometry를 약간 둥글게)
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 1.6, 1.6, 10, 10, 10),
        new THREE.MeshPhongMaterial({
          color: 0xaaff44,
          shininess: 100,
          emissive: 0x88dd22,
          emissiveIntensity: 0.6
        })
      );
      cell.add(body);

      return cell;
    };

    const createCell13 = () => { // NK세포 - 마젠타 삼각뿔 🔺
      const cell = new THREE.Group();

      // 3개의 삼각뿔을 합친 형태 (3방향)
      const directions = [
        [1, 0, 0],
        [-0.5, 0, 0.866],
        [-0.5, 0, -0.866]
      ];

      directions.forEach(dir => {
        const pyramid = new THREE.Mesh(
          new THREE.ConeGeometry(0.7, 1.5, 3),
          new THREE.MeshPhongMaterial({
            color: 0xff44aa,
            shininess: 100,
            emissive: 0xff2288,
            emissiveIntensity: 0.6
          })
        );

        const length = Math.sqrt(dir[0]*dir[0] + dir[2]*dir[2]);
        const normalized = [dir[0]/length, 0, dir[2]/length];

        pyramid.position.set(normalized[0] * 0.7, 0, normalized[2] * 0.7);

        const up = new THREE.Vector3(0, 1, 0);
        const target = new THREE.Vector3(normalized[0], 0, normalized[2]);
        const quaternion = new THREE.Quaternion();
        quaternion.setFromUnitVectors(up, target);
        pyramid.setRotationFromQuaternion(quaternion);

        cell.add(pyramid);
      });

      return cell;
    };

    const createCell14 = () => { // 형질세포 - 스카이블루 원뿔 🔵
      const cell = new THREE.Group();

      // 사이토플라즘 (B세포보다 크고 타원형)
      const cytoplasm = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xeeddff,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      cytoplasm.scale.set(1, 1.2, 1); // 약간 길쭉한 모양
      cell.add(cytoplasm);

      // 편심 핵 (한쪽으로 치우친 핵 - 형질세포의 특징)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0x6644bb,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.position.set(-0.5, -0.3, 0); // 한쪽으로 치우침
      cell.add(nucleus);

      // 거친 소포체 (RER) - 항체 생산 공장 (많은 리보솜)
      for (let i = 0; i < 30; i++) {
        const rer = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0x8866dd,
            emissive: 0x6644bb,
            emissiveIntensity: 0.2,
            shininess: 60
          })
        );

        // 핵 주변에 많이 분포
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = 0.8 + Math.random() * 0.8;

        rer.position.set(
          r * Math.sin(phi) * Math.cos(theta) - 0.3,
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );

        cell.add(rer);
      }

      // 골지체 (항체 포장 - 핵 반대편)
      for (let i = 0; i < 8; i++) {
        const golgi = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.15, 0.25),
          new THREE.MeshPhongMaterial({
            color: 0xaa88ee,
            transparent: true,
            opacity: 0.8,
            shininess: 50
          })
        );

        golgi.position.set(
          0.6 + (Math.random() - 0.5) * 0.3,
          (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 0.3
        );

        golgi.rotation.set(
          Math.random() * 0.5,
          Math.random() * 0.5,
          Math.random() * 0.5
        );

        cell.add(golgi);
      }

      // 분비 소포 (항체가 담긴 작은 주머니들)
      for (let i = 0; i < 15; i++) {
        const vesicle = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xbb99ff,
            emissive: 0x9977dd,
            emissiveIntensity: 0.2,
            shininess: 70
          })
        );

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = 1.2 + Math.random() * 0.5;

        vesicle.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );

        cell.add(vesicle);
      }

      return cell;
    };

    const createCell15 = () => { // Cell 15: Myeloblast (골수모세포)
      const cell = new THREE.Group();

      // 사이토플라즘 (미성숙 세포 - 밝은 색)
      const cytoplasm = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xeeffff,
          transparent: true,
          opacity: 0.75,
          shininess: 50
        })
      );
      cell.add(cytoplasm);

      // 큰 핵 (미성숙 세포의 특징 - 세포의 대부분 차지)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(1.4, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0x8855dd,
          transparent: true,
          opacity: 0.9,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 인 (Nucleolus) - 핵 내부의 밝은 구조물 (미성숙 세포에 뚜렷함)
      for (let i = 0; i < 3; i++) {
        const nucleolus = new THREE.Mesh(
          new THREE.SphereGeometry(0.25, 16, 16),
          new THREE.MeshPhongMaterial({
            color: 0xaa77ff,
            emissive: 0x8855dd,
            emissiveIntensity: 0.3,
            shininess: 70
          })
        );

        nucleolus.position.set(
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 1.2
        );

        cell.add(nucleolus);
      }

      // 미토콘드리아 (적음 - 미성숙 세포)
      for (let i = 0; i < 8; i++) {
        const mitochondria = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.3, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9988,
            emissive: 0xff7766,
            emissiveIntensity: 0.15,
            shininess: 60
          })
        );

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = 1.0 + Math.random() * 0.5;

        mitochondria.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );

        mitochondria.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );

        cell.add(mitochondria);
      }

      // 리보솜 (RNA 합성 - 작은 점들)
      for (let i = 0; i < 20; i++) {
        const ribosome = new THREE.Mesh(
          new THREE.SphereGeometry(0.05, 6, 6),
          new THREE.MeshPhongMaterial({
            color: 0xaaddff,
            emissive: 0x88bbdd,
            emissiveIntensity: 0.1
          })
        );

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 1.6;

        ribosome.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );

        cell.add(ribosome);
      }

      return cell;
    };

    const createCell16 = () => { // Cell 16: Memory T Cell (기억 T세포)
      const cell = new THREE.Group();

      // 사이토플라즘 (T세포와 유사하지만 약간 다름)
      const cytoplasm = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xeeddff,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      cell.add(cytoplasm);

      // 핵 (림프구 특성)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0x6655bb,
          transparent: true,
          opacity: 0.9,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // CD45RO 수용체 (기억 T세포 마커 - 더 많음)
      for (let i = 0; i < 20; i++) {
        const receptor = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.14, 0.3, 8),
          new THREE.MeshPhongMaterial({
            color: 0x9977ee,
            emissive: 0x7755cc,
            emissiveIntensity: 0.2,
            shininess: 60
          })
        );

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;

        const x = Math.sin(phi) * Math.cos(theta);
        const y = Math.sin(phi) * Math.sin(theta);
        const z = Math.cos(phi);

        receptor.position.set(x * 1.5, y * 1.5, z * 1.5);
        receptor.lookAt(x * 2, y * 2, z * 2);

        cell.add(receptor);
      }

      // 미토콘드리아 (더 많음 - 장기 생존을 위한 에너지)
      for (let i = 0; i < 12; i++) {
        const mitochondria = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.35, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffaa88,
            emissive: 0xff8866,
            emissiveIntensity: 0.2,
            shininess: 60
          })
        );

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 1.2;

        mitochondria.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );

        mitochondria.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );

        cell.add(mitochondria);
      }

      return cell;
    };

    const createCell17 = () => { // Cell 17: Neuron (뉴런)
      const cell = new THREE.Group();

      // 세포체 (Soma - 신경세포 몸체)
      const soma = new THREE.Mesh(
        new THREE.SphereGeometry(1.4, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xffeecc,
          transparent: true,
          opacity: 0.75,
          shininess: 50
        })
      );
      cell.add(soma);

      // 핵 (큰 핵)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 축삭 (Axon - 긴 신경 섬유, 한 개)
      const axonSegments = 8;
      for (let i = 0; i < axonSegments; i++) {
        const segment = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.6, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffddaa,
            transparent: true,
            opacity: 0.8,
            shininess: 40
          })
        );

        segment.position.set(0, 0, -1.5 - i * 0.6);
        cell.add(segment);

        // 수초 (Myelin sheath - 축삭을 감싼 절연체)
        if (i % 2 === 0 && i < axonSegments - 1) {
          const myelin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.18, 0.5, 8),
            new THREE.MeshPhongMaterial({
              color: 0xffffff,
              emissive: 0xeeeeee,
              emissiveIntensity: 0.1,
              shininess: 70
            })
          );
          myelin.position.copy(segment.position);
          cell.add(myelin);
        }
      }

      // 축삭 말단 (Axon terminals - 시냅스 단추들)
      for (let i = 0; i < 5; i++) {
        const terminal = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 12, 12),
          new THREE.MeshPhongMaterial({
            color: 0xffaa66,
            emissive: 0xff8844,
            emissiveIntensity: 0.25,
            shininess: 60
          })
        );

        terminal.position.set(
          (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.5) * 0.8,
          -6 - Math.random() * 0.5
        );

        cell.add(terminal);
      }

      // 수상돌기 (Dendrites - 여러 개의 가지)
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;

        // 각 수상돌기는 여러 세그먼트로 구성 (점점 가늘어짐)
        for (let j = 0; j < 4; j++) {
          const segment = new THREE.Mesh(
            new THREE.CylinderGeometry(
              0.15 - j * 0.03,
              0.18 - j * 0.03,
              0.5,
              8
            ),
            new THREE.MeshPhongMaterial({
              color: 0xffeecc,
              transparent: true,
              opacity: 0.75 - j * 0.1,
              shininess: 40
            })
          );

          const dist = 1.5 + j * 0.6;
          const bendAngle = angle + (Math.random() - 0.5) * 0.4;
          const elevation = (Math.random() - 0.5) * 0.5;

          segment.position.set(
            Math.cos(bendAngle) * dist,
            Math.sin(bendAngle) * dist,
            elevation
          );

          segment.rotation.z = bendAngle;
          segment.rotation.y = elevation;

          cell.add(segment);
        }
      }

      // 니슬 소체 (Nissl bodies - 단백질 합성)
      for (let i = 0; i < 10; i++) {
        const nissl = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0x9988cc,
            emissive: 0x7766aa,
            emissiveIntensity: 0.15
          })
        );

        nissl.position.set(
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 1.8
        );

        cell.add(nissl);
      }

      return cell;
    };

    const createCell18 = () => { // Cell 18: Astrocyte (성상세포)
      const cell = new THREE.Group();

      // 세포체 (별 모양의 중심)
      const soma = new THREE.Mesh(
        new THREE.SphereGeometry(1.3, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xeeffee,
          transparent: true,
          opacity: 0.75,
          shininess: 50
        })
      );
      cell.add(soma);

      // 핵
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.8, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0x66aa66,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 성상돌기 (Astrocyte processes - 별 모양으로 뻗은 많은 가지)
      for (let i = 0; i < 15; i++) {
        const angle = Math.random() * Math.PI * 2;
        const elevation = (Math.random() - 0.5) * Math.PI;

        // 각 돌기는 여러 세그먼트로 구성
        for (let j = 0; j < 5; j++) {
          const segment = new THREE.Mesh(
            new THREE.CylinderGeometry(
              0.12 - j * 0.02,
              0.15 - j * 0.02,
              0.5,
              8
            ),
            new THREE.MeshPhongMaterial({
              color: 0xddffdd,
              transparent: true,
              opacity: 0.8 - j * 0.1,
              shininess: 40
            })
          );

          const dist = 1.4 + j * 0.6;
          const bendAngle = angle + (Math.random() - 0.5) * 0.3;
          const bendElevation = elevation + (Math.random() - 0.5) * 0.3;

          segment.position.set(
            Math.cos(bendAngle) * Math.cos(bendElevation) * dist,
            Math.sin(bendAngle) * Math.cos(bendElevation) * dist,
            Math.sin(bendElevation) * dist
          );

          segment.rotation.z = bendAngle;
          segment.rotation.y = bendElevation;

          cell.add(segment);

          // 끝발 (End feet - 혈관에 붙는 부분)
          if (j === 4) {
            const endFoot = new THREE.Mesh(
              new THREE.SphereGeometry(0.15, 8, 8),
              new THREE.MeshPhongMaterial({
                color: 0xaaddaa,
                emissive: 0x88bb88,
                emissiveIntensity: 0.2
              })
            );
            endFoot.position.copy(segment.position);
            endFoot.position.x += Math.cos(bendAngle) * 0.3;
            endFoot.position.y += Math.sin(bendAngle) * 0.3;
            cell.add(endFoot);
          }
        }
      }

      // 글리코겐 과립 (에너지 저장)
      for (let i = 0; i < 10; i++) {
        const glycogen = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0x99cc99,
            emissive: 0x77aa77,
            emissiveIntensity: 0.15
          })
        );

        glycogen.position.set(
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 1.8
        );

        cell.add(glycogen);
      }

      return cell;
    };

    const createCell19 = () => { // Cell 19: Microglia (미세아교세포)
      const cell = new THREE.Group();

      // 세포체 (작고 불규칙)
      const soma = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xffeeaa,
          transparent: true,
          opacity: 0.75,
          shininess: 50
        })
      );
      soma.scale.set(1.2, 0.9, 1.1);
      cell.add(soma);

      // 핵 (타원형)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x7755aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.scale.set(1.3, 0.8, 1.0);
      cell.add(nucleus);

      // 돌기 (Processes - 가시처럼 뻗은 짧은 돌기들, 면역 활성화 시 많아짐)
      for (let i = 0; i < 12; i++) {
        const angle = Math.random() * Math.PI * 2;
        const elevation = (Math.random() - 0.5) * Math.PI * 0.8;

        // 각 돌기는 짧고 가시처럼
        for (let j = 0; j < 3; j++) {
          const segment = new THREE.Mesh(
            new THREE.ConeGeometry(
              0.12 - j * 0.03,
              0.4,
              6
            ),
            new THREE.MeshPhongMaterial({
              color: 0xffddaa,
              transparent: true,
              opacity: 0.8 - j * 0.15,
              shininess: 40
            })
          );

          const dist = 1.1 + j * 0.5;
          const bendAngle = angle + (Math.random() - 0.5) * 0.4;

          const x = Math.cos(bendAngle) * Math.cos(elevation) * dist;
          const y = Math.sin(bendAngle) * Math.cos(elevation) * dist;
          const z = Math.sin(elevation) * dist;

          segment.position.set(x, y, z);
          segment.lookAt(x * 1.5, y * 1.5, z * 1.5);

          cell.add(segment);
        }
      }

      // 리소좀 (식균작용 - 많음)
      for (let i = 0; i < 15; i++) {
        const lysosome = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2,
            shininess: 60
          })
        );

        lysosome.position.set(
          (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 1.5
        );

        cell.add(lysosome);
      }

      return cell;
    };

    const createCell20 = () => { // Cell 20: Oligodendrocyte (희소돌기아교세포)
      const cell = new THREE.Group();

      // 세포체 (작음)
      const soma = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xffeeff,
          transparent: true,
          opacity: 0.75,
          shininess: 50
        })
      );
      cell.add(soma);

      // 핵
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x8866bb,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 돌기 (Processes - 수초를 형성하는 가지들, 여러 축삭에 연결)
      for (let i = 0; i < 10; i++) {
        const angle = Math.random() * Math.PI * 2;
        const elevation = (Math.random() - 0.5) * Math.PI * 0.6;

        // 각 돌기는 여러 세그먼트로 구성
        for (let j = 0; j < 4; j++) {
          const segment = new THREE.Mesh(
            new THREE.CylinderGeometry(
              0.1 - j * 0.02,
              0.12 - j * 0.02,
              0.5,
              8
            ),
            new THREE.MeshPhongMaterial({
              color: 0xeeddff,
              transparent: true,
              opacity: 0.8 - j * 0.12,
              shininess: 40
            })
          );

          const dist = 1.1 + j * 0.6;
          const bendAngle = angle + (Math.random() - 0.5) * 0.2;

          segment.position.set(
            Math.cos(bendAngle) * Math.cos(elevation) * dist,
            Math.sin(bendAngle) * Math.cos(elevation) * dist,
            Math.sin(elevation) * dist
          );

          segment.rotation.z = bendAngle;
          segment.rotation.y = elevation;

          cell.add(segment);

          // 수초 형성 부위 (Myelin sheath production site - 가지 끝)
          if (j === 3) {
            const myelinSite = new THREE.Mesh(
              new THREE.TorusGeometry(0.2, 0.08, 8, 12),
              new THREE.MeshPhongMaterial({
                color: 0xffffff,
                emissive: 0xeeeeff,
                emissiveIntensity: 0.15,
                shininess: 70
              })
            );

            myelinSite.position.copy(segment.position);
            myelinSite.position.x += Math.cos(bendAngle) * 0.3;
            myelinSite.position.y += Math.sin(bendAngle) * 0.3;

            myelinSite.rotation.z = bendAngle;
            myelinSite.rotation.y = elevation;

            cell.add(myelinSite);
          }
        }
      }

      // 미토콘드리아
      for (let i = 0; i < 8; i++) {
        const mitochondria = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.25, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffaa99,
            emissive: 0xff8877,
            emissiveIntensity: 0.15,
            shininess: 60
          })
        );

        mitochondria.position.set(
          (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 1.4
        );

        mitochondria.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );

        cell.add(mitochondria);
      }

      return cell;
    };

    const createCell21 = () => { // Cell 21: Schwann Cell (슈반세포)
      const cell = new THREE.Group();

      // 세포체 (축삭을 감싸는 부분)
      const soma = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.75,
          shininess: 50
        })
      );
      soma.scale.set(1.5, 0.8, 0.8); // 길쭉한 모양
      cell.add(soma);

      // 핵
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x7755aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.position.set(0, 0.3, 0);
      cell.add(nucleus);

      // 수초 (Myelin sheath - 축삭을 감싼 여러 겹의 막)
      // 나선형으로 축삭을 감싸는 구조
      for (let i = 0; i < 8; i++) {
        const myelinLayer = new THREE.Mesh(
          new THREE.CylinderGeometry(0.6 + i * 0.08, 0.6 + i * 0.08, 0.4, 16),
          new THREE.MeshPhongMaterial({
            color: 0xffffff,
            emissive: 0xeeeeee,
            emissiveIntensity: 0.1,
            transparent: true,
            opacity: 0.7 - i * 0.05,
            shininess: 70
          })
        );

        myelinLayer.position.set(0, -0.5, 0);
        myelinLayer.rotation.x = Math.PI / 2;
        cell.add(myelinLayer);
      }

      // 랑비에 결절 (Node of Ranvier - 수초가 끊긴 부분)
      for (let i = 0; i < 2; i++) {
        const node = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.25, 0.15, 12),
          new THREE.MeshPhongMaterial({
            color: 0xffccaa,
            emissive: 0xffaa88,
            emissiveIntensity: 0.15,
            shininess: 60
          })
        );

        node.position.set(0, -0.5 + (i - 0.5) * 1, 0);
        node.rotation.x = Math.PI / 2;
        cell.add(node);
      }

      // 미토콘드리아
      for (let i = 0; i < 6; i++) {
        const mitochondria = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.25, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffaa99,
            emissive: 0xff8877,
            emissiveIntensity: 0.15,
            shininess: 60
          })
        );

        mitochondria.position.set(
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 0.6 + 0.3,
          (Math.random() - 0.5) * 1.2
        );

        mitochondria.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );

        cell.add(mitochondria);
      }

      return cell;
    };

    const createCell22 = () => { // Cell 22: Ependymal Cell (뇌실막세포)
      const cell = new THREE.Group();

      // 세포체 (원주형)
      const soma = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.9, 2, 24),
        new THREE.MeshPhongMaterial({
          color: 0xeeffff,
          transparent: true,
          opacity: 0.75,
          shininess: 50
        })
      );
      cell.add(soma);

      // 핵 (타원형)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x7766aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.scale.set(1, 1.3, 1);
      cell.add(nucleus);

      // 섬모 (Cilia - 뇌척수액을 순환시키는 털)
      // 윗면에 많은 섬모들
      for (let i = 0; i < 25; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.7;

        const cilium = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.02, 0.8, 6),
          new THREE.MeshPhongMaterial({
            color: 0xccffff,
            emissive: 0xaaddff,
            emissiveIntensity: 0.15,
            transparent: true,
            opacity: 0.8,
            shininess: 60
          })
        );

        cilium.position.set(
          Math.cos(angle) * radius,
          1.4,
          Math.sin(angle) * radius
        );

        // 섬모가 약간 흔들리는 것처럼
        cilium.rotation.x = (Math.random() - 0.5) * 0.3;
        cilium.rotation.z = (Math.random() - 0.5) * 0.3;

        cell.add(cilium);
      }

      // 기저체 (Basal bodies - 섬모의 기반)
      for (let i = 0; i < 15; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.6;

        const basalBody = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0x99ddff,
            emissive: 0x77bbdd,
            emissiveIntensity: 0.2,
            shininess: 70
          })
        );

        basalBody.position.set(
          Math.cos(angle) * radius,
          0.9,
          Math.sin(angle) * radius
        );

        cell.add(basalBody);
      }

      // 미토콘드리아 (많음 - 섬모 운동에 필요)
      for (let i = 0; i < 10; i++) {
        const mitochondria = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffaa99,
            emissive: 0xff8877,
            emissiveIntensity: 0.15,
            shininess: 60
          })
        );

        mitochondria.position.set(
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 1.2
        );

        mitochondria.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );

        cell.add(mitochondria);
      }

      return cell;
    };

    const createCell23 = () => { // Cell 23: Sensory Neuron (감각신경세포)
      const cell = new THREE.Group();

      // 세포체 (Soma - 감각 신호를 받는 부분)
      const soma = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xffeecc,
          transparent: true,
          opacity: 0.75,
          shininess: 50
        })
      );
      cell.add(soma);

      // 핵
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 감각 수용체 (Sensory receptors - 자극을 감지하는 구조)
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const receptor = new THREE.Mesh(
          new THREE.ConeGeometry(0.15, 0.5, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffcc99,
            emissive: 0xffaa66,
            emissiveIntensity: 0.2,
            shininess: 60
          })
        );
        const radius = 1.3;
        receptor.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          (Math.random() - 0.5) * 0.4
        );
        // 수용체가 바깥을 향하도록
        receptor.rotation.z = angle + Math.PI / 2;
        cell.add(receptor);
      }

      // 축삭 (Axon - 중추신경으로 신호 전달)
      const axonSegments = 6;
      for (let i = 0; i < axonSegments; i++) {
        const segment = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.15, 0.6, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffddaa,
            transparent: true,
            opacity: 0.8,
            shininess: 40
          })
        );
        segment.position.set(0, 0, 1.5 + i * 0.6);
        cell.add(segment);

        // 수초 (Myelin)
        if (i % 2 === 0 && i < axonSegments - 1) {
          const myelin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 0.2, 0.5, 8),
            new THREE.MeshPhongMaterial({
              color: 0xffffff,
              emissive: 0xeeeeee,
              emissiveIntensity: 0.1,
              shininess: 70
            })
          );
          myelin.position.copy(segment.position);
          cell.add(myelin);
        }
      }

      // 축삭 말단 (시냅스로 신호 전달)
      for (let i = 0; i < 4; i++) {
        const terminal = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 12, 12),
          new THREE.MeshPhongMaterial({
            color: 0xffaa66,
            emissive: 0xff8844,
            emissiveIntensity: 0.25,
            shininess: 60
          })
        );
        terminal.position.set(
          (Math.random() - 0.5) * 0.6,
          (Math.random() - 0.5) * 0.6,
          5 + Math.random() * 0.4
        );
        cell.add(terminal);
      }

      // 미토콘드리아 (에너지 공급)
      for (let i = 0; i < 8; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 0.9;
        mito.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(mito);
      }

      return cell;
    };

    const createCell24 = () => { // Cell 24: Motor Neuron (운동신경세포)
      const cell = new THREE.Group();

      // 세포체 (Soma - 척수에 위치)
      const soma = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xffeecc,
          transparent: true,
          opacity: 0.75,
          shininess: 50
        })
      );
      cell.add(soma);

      // 큰 핵 (운동신경세포는 큰 핵을 가짐)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 수상돌기 (Dendrites - 신호를 받는 가지)
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        for (let j = 0; j < 3; j++) {
          const segment = new THREE.Mesh(
            new THREE.CylinderGeometry(
              0.18 - j * 0.04,
              0.2 - j * 0.04,
              0.5,
              8
            ),
            new THREE.MeshPhongMaterial({
              color: 0xffeecc,
              transparent: true,
              opacity: 0.75 - j * 0.1,
              shininess: 40
            })
          );
          const dist = 1.6 + j * 0.6;
          const bendAngle = angle + (Math.random() - 0.5) * 0.4;
          const elevation = (Math.random() - 0.5) * 0.6;
          segment.position.set(
            Math.cos(bendAngle) * dist,
            Math.sin(bendAngle) * dist,
            elevation
          );
          segment.rotation.z = bendAngle;
          segment.rotation.y = elevation;
          cell.add(segment);
        }
      }

      // 축삭 (Axon - 근육으로 신호 전달, 매우 길고 두꺼움)
      const axonSegments = 10;
      for (let i = 0; i < axonSegments; i++) {
        const segment = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.2, 0.7, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffddaa,
            transparent: true,
            opacity: 0.8,
            shininess: 40
          })
        );
        segment.position.set(0, 0, -1.8 - i * 0.7);
        cell.add(segment);

        // 수초 (Myelin - 빠른 신호전달)
        if (i % 2 === 0 && i < axonSegments - 1) {
          const myelin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.25, 0.6, 8),
            new THREE.MeshPhongMaterial({
              color: 0xffffff,
              emissive: 0xeeeeee,
              emissiveIntensity: 0.1,
              shininess: 70
            })
          );
          myelin.position.copy(segment.position);
          cell.add(myelin);
        }
      }

      // 신경근 접합부 (Neuromuscular junction - 근육과 연결)
      for (let i = 0; i < 6; i++) {
        const junction = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 12, 12),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.3,
            shininess: 60
          })
        );
        junction.position.set(
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 1.2,
          -9 - Math.random() * 0.5
        );
        cell.add(junction);
      }

      // 니슬 소체 (Nissl bodies - 단백질 합성, 운동신경세포에 많음)
      for (let i = 0; i < 15; i++) {
        const nissl = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0x9988cc,
            emissive: 0x7766aa,
            emissiveIntensity: 0.15
          })
        );
        nissl.position.set(
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2
        );
        cell.add(nissl);
      }

      return cell;
    };

    const createCell25 = () => { // Cell 25: Skeletal Muscle Cell (골격근세포)
      const cell = new THREE.Group();

      // 근육 섬유 (매우 길고 원통형, 다핵세포)
      const muscleFiber = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 8, 16),
        new THREE.MeshPhongMaterial({
          color: 0xffccbb,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      muscleFiber.rotation.x = Math.PI / 2;
      cell.add(muscleFiber);

      // 여러 개의 핵들 (골격근은 다핵세포)
      for (let i = 0; i < 8; i++) {
        const nucleus = new THREE.Mesh(
          new THREE.SphereGeometry(0.25, 16, 16),
          new THREE.MeshPhongMaterial({
            color: 0x6655aa,
            transparent: true,
            opacity: 0.85,
            shininess: 50
          })
        );
        nucleus.scale.set(1.8, 0.8, 0.8);
        nucleus.position.set(
          0.5 * Math.cos((i / 8) * Math.PI * 2),
          0.5 * Math.sin((i / 8) * Math.PI * 2),
          -3 + i * 0.9
        );
        cell.add(nucleus);
      }

      // 가로무늬 (Striation - 골격근의 특징)
      for (let i = 0; i < 16; i++) {
        const stripe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.82, 0.82, 0.15, 16),
          new THREE.MeshPhongMaterial({
            color: i % 2 === 0 ? 0xdd9988 : 0xffddcc,
            emissive: i % 2 === 0 ? 0xcc8877 : 0xffccbb,
            emissiveIntensity: 0.15,
            shininess: 60
          })
        );
        stripe.rotation.x = Math.PI / 2;
        stripe.position.z = -3.5 + i * 0.5;
        cell.add(stripe);
      }

      // 근원섬유 (Myofibrils - 수축 단백질)
      for (let j = 0; j < 6; j++) {
        const angle = (j / 6) * Math.PI * 2;
        const radius = 0.5;
        for (let i = 0; i < 15; i++) {
          const myofibril = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6),
            new THREE.MeshPhongMaterial({
              color: 0xff9988,
              emissive: 0xff7766,
              emissiveIntensity: 0.2,
              transparent: true,
              opacity: 0.8
            })
          );
          myofibril.rotation.x = Math.PI / 2;
          myofibril.position.set(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius,
            -3.5 + i * 0.5
          );
          cell.add(myofibril);
        }
      }

      // 미토콘드리아 (근육은 에너지를 많이 소비)
      for (let i = 0; i < 20; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.8, 0.8, 0.8);
        const angle = Math.random() * Math.PI * 2;
        const radius = 0.6;
        mito.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          -3.5 + Math.random() * 7
        );
        cell.add(mito);
      }

      return cell;
    };

    const createCell26 = () => { // Cell 26: Smooth Muscle Cell (평활근세포)
      const cell = new THREE.Group();

      // 세포체 (방추형 - 가운데가 두껍고 양 끝이 가늘다)
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 6, 16),
        new THREE.MeshPhongMaterial({
          color: 0xffddcc,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      body.scale.set(1, 1, 1);
      // 방추 모양을 만들기 위한 중간 부분 확장
      const middleBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 16, 16),
        new THREE.MeshPhongMaterial({
          color: 0xffddcc,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      middleBody.scale.set(1, 1, 2.5);
      cell.add(body);
      cell.add(middleBody);

      // 핵 (방추형 핵, 세포 중앙에 위치)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 16, 16),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.scale.set(0.8, 0.8, 2.0); // 긴 타원형
      cell.add(nucleus);

      // 근원섬유 (평활근은 가로무늬가 없고 비정형적으로 배열)
      for (let i = 0; i < 30; i++) {
        const myofilament = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6),
          new THREE.MeshPhongMaterial({
            color: 0xffaa99,
            emissive: 0xff8866,
            emissiveIntensity: 0.15,
            transparent: true,
            opacity: 0.75
          })
        );
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.4;
        myofilament.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          (Math.random() - 0.5) * 4.5
        );
        myofilament.rotation.x = (Math.random() - 0.5) * 0.5;
        myofilament.rotation.y = (Math.random() - 0.5) * 0.5;
        cell.add(myofilament);
      }

      // Dense bodies (수축력 전달 구조)
      for (let i = 0; i < 12; i++) {
        const denseBody = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0x885566,
            emissive: 0x664433,
            emissiveIntensity: 0.2
          })
        );
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.45;
        denseBody.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          (Math.random() - 0.5) * 4.5
        );
        cell.add(denseBody);
      }

      // 미토콘드리아 (평활근도 에너지 필요)
      for (let i = 0; i < 10; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.45;
        mito.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          (Math.random() - 0.5) * 4.5
        );
        cell.add(mito);
      }

      return cell;
    };

    const createCell27 = () => { // Cell 27: Cardiac Muscle Cell (심근세포)
      const cell = new THREE.Group();

      // 세포체 (원통형이지만 골격근보다 짧고 가지가 있음)
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 4, 16),
        new THREE.MeshPhongMaterial({
          color: 0xffccbb,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      body.rotation.x = Math.PI / 2;
      cell.add(body);

      // 핵 (1-2개의 핵, 세포 중앙에 위치)
      for (let i = 0; i < 2; i++) {
        const nucleus = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 20, 20),
          new THREE.MeshPhongMaterial({
            color: 0x6655aa,
            transparent: true,
            opacity: 0.85,
            shininess: 50
          })
        );
        nucleus.position.set(
          (i - 0.5) * 0.6,
          0,
          0
        );
        cell.add(nucleus);
      }

      // 가로무늬 (Striation - 골격근보다 덜 뚜렷하지만 존재)
      for (let i = 0; i < 12; i++) {
        const stripe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.92, 0.92, 0.12, 16),
          new THREE.MeshPhongMaterial({
            color: i % 2 === 0 ? 0xdd9988 : 0xffddcc,
            emissive: i % 2 === 0 ? 0xcc8877 : 0xffccbb,
            emissiveIntensity: 0.12,
            shininess: 60
          })
        );
        stripe.rotation.x = Math.PI / 2;
        stripe.position.z = -1.8 + i * 0.35;
        cell.add(stripe);
      }

      // 인터칼레이티드 디스크 (Intercalated discs - 세포 간 연결, 심근의 특징)
      for (let i = 0; i < 3; i++) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 0.08, 16),
          new THREE.MeshPhongMaterial({
            color: 0x886655,
            emissive: 0x775544,
            emissiveIntensity: 0.25,
            shininess: 70
          })
        );
        disc.rotation.x = Math.PI / 2;
        disc.position.z = -1.5 + i * 1.5;
        cell.add(disc);
      }

      // 근원섬유 (Myofibrils)
      for (let j = 0; j < 8; j++) {
        const angle = (j / 8) * Math.PI * 2;
        const radius = 0.6;
        for (let i = 0; i < 11; i++) {
          const myofibril = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6),
            new THREE.MeshPhongMaterial({
              color: 0xff9988,
              emissive: 0xff7766,
              emissiveIntensity: 0.2,
              transparent: true,
              opacity: 0.8
            })
          );
          myofibril.rotation.x = Math.PI / 2;
          myofibril.position.set(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius,
            -1.8 + i * 0.35
          );
          cell.add(myofibril);
        }
      }

      // 미토콘드리아 (심근은 매우 많은 에너지를 소비 - 미토콘드리아가 매우 많음)
      for (let i = 0; i < 30; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.25
          })
        );
        mito.scale.set(1.8, 0.8, 0.8);
        const angle = Math.random() * Math.PI * 2;
        const radius = 0.7;
        mito.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          -1.8 + Math.random() * 3.6
        );
        cell.add(mito);
      }

      // 가지 (Branching - 심근세포는 다른 심근세포와 연결되는 가지가 있음)
      for (let i = 0; i < 2; i++) {
        const branch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.4, 0.3, 1.2, 12),
          new THREE.MeshPhongMaterial({
            color: 0xffccbb,
            transparent: true,
            opacity: 0.7,
            shininess: 50
          })
        );
        const angle = (i / 2) * Math.PI * 2 + Math.PI / 4;
        branch.position.set(
          Math.cos(angle) * 0.9,
          Math.sin(angle) * 0.9,
          (i - 0.5) * 1.2
        );
        branch.rotation.z = angle;
        branch.rotation.x = (Math.random() - 0.5) * 0.5;
        cell.add(branch);
      }

      return cell;
    };

    const createCell28 = () => { // Cell 28: Squamous Epithelial Cell (편평상피세포)
      const cell = new THREE.Group();

      // 세포체 (매우 납작한 형태 - 편평상피의 특징)
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(2, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.65,
          shininess: 50
        })
      );
      body.scale.set(1, 0.15, 1); // 매우 납작하게
      cell.add(body);

      // 핵 (납작한 타원형)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.scale.set(1.2, 0.25, 1); // 핵도 납작하게
      cell.add(nucleus);

      // 세포막 (테두리 강조)
      const membrane = new THREE.Mesh(
        new THREE.TorusGeometry(1.95, 0.08, 12, 32),
        new THREE.MeshPhongMaterial({
          color: 0xffccaa,
          emissive: 0xffbb99,
          emissiveIntensity: 0.15,
          shininess: 60
        })
      );
      membrane.rotation.x = Math.PI / 2;
      cell.add(membrane);

      // 미토콘드리아 (비교적 적음)
      for (let i = 0; i < 6; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.4, 0.8);
        const angle = (i / 6) * Math.PI * 2;
        const radius = 1.2;
        mito.position.set(
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 0.15,
          Math.sin(angle) * radius
        );
        cell.add(mito);
      }

      // 세포질 (얇은 층)
      for (let i = 0; i < 8; i++) {
        const cytoplasm = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffddcc,
            transparent: true,
            opacity: 0.5
          })
        );
        const angle = (i / 8) * Math.PI * 2;
        const radius = 0.8 + Math.random() * 0.8;
        cytoplasm.position.set(
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 0.15,
          Math.sin(angle) * radius
        );
        cell.add(cytoplasm);
      }

      return cell;
    };

    const createCell29 = () => { // Cell 29: Cuboidal Epithelial Cell (입방상피세포)
      const cell = new THREE.Group();

      // 세포체 (정육면체 모양)
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.8, 1.8),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      cell.add(body);

      // 핵 (구형, 세포 중앙에 위치)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 세포막 (모서리 강조)
      for (let i = 0; i < 12; i++) {
        const edge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 1.85, 6),
          new THREE.MeshPhongMaterial({
            color: 0xffccaa,
            emissive: 0xffbb99,
            emissiveIntensity: 0.15
          })
        );

        // 12개의 모서리를 따라 배치
        if (i < 4) { // 위쪽 4개 모서리
          const angle = (i / 4) * Math.PI * 2;
          edge.position.set(Math.cos(angle) * 0.9, 0.9, Math.sin(angle) * 0.9);
          edge.rotation.z = angle;
        } else if (i < 8) { // 아래쪽 4개 모서리
          const angle = ((i - 4) / 4) * Math.PI * 2;
          edge.position.set(Math.cos(angle) * 0.9, -0.9, Math.sin(angle) * 0.9);
          edge.rotation.z = angle;
        } else { // 측면 4개 모서리
          const angle = ((i - 8) / 4) * Math.PI * 2;
          edge.position.set(Math.cos(angle) * 0.9, 0, Math.sin(angle) * 0.9);
          edge.rotation.x = Math.PI / 2;
        }
        cell.add(edge);
      }

      // 미토콘드리아 (중간 정도)
      for (let i = 0; i < 10; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        mito.position.set(
          (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 1.4
        );
        cell.add(mito);
      }

      // 소포체 (작은 점들)
      for (let i = 0; i < 15; i++) {
        const er = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 6, 6),
          new THREE.MeshPhongMaterial({
            color: 0xddaa99,
            emissive: 0xcc9988,
            emissiveIntensity: 0.1
          })
        );
        er.position.set(
          (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 1.5
        );
        cell.add(er);
      }

      return cell;
    };

    const createCell30 = () => { // Cell 30: Columnar Epithelial Cell (원주상피세포)
      const cell = new THREE.Group();

      // 세포체 (원주형 - 키가 크고 좁은 형태)
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.7, 3.5, 16),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      cell.add(body);

      // 핵 (타원형, 세포 하단에 위치)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.scale.set(1, 1.3, 1);
      nucleus.position.y = -0.8;
      cell.add(nucleus);

      // 미세융모 (Microvilli - 세포 상단에 많음, 흡수 기능)
      for (let i = 0; i < 20; i++) {
        const microvillus = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.02, 0.4, 6),
          new THREE.MeshPhongMaterial({
            color: 0xffddcc,
            emissive: 0xffccbb,
            emissiveIntensity: 0.15,
            shininess: 60
          })
        );
        const angle = (i / 20) * Math.PI * 2;
        const radius = Math.random() * 0.5;
        microvillus.position.set(
          Math.cos(angle) * radius,
          1.95,
          Math.sin(angle) * radius
        );
        cell.add(microvillus);
      }

      // 미토콘드리아 (많음 - 흡수 기능에 에너지 필요)
      for (let i = 0; i < 15; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.55;
        mito.position.set(
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 3,
          Math.sin(angle) * radius
        );
        cell.add(mito);
      }

      // 골지체 (분비 기능)
      for (let i = 0; i < 5; i++) {
        const golgi = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xddaa88,
            emissive: 0xcc9977,
            emissiveIntensity: 0.15
          })
        );
        golgi.scale.set(1.8, 0.5, 1.2);
        const angle = (i / 5) * Math.PI * 2;
        golgi.position.set(
          Math.cos(angle) * 0.4,
          0.5 + i * 0.3,
          Math.sin(angle) * 0.4
        );
        cell.add(golgi);
      }

      // 소포체
      for (let i = 0; i < 12; i++) {
        const er = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 6, 6),
          new THREE.MeshPhongMaterial({
            color: 0xddaa99,
            emissive: 0xcc9988,
            emissiveIntensity: 0.1
          })
        );
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.6;
        er.position.set(
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 2.5,
          Math.sin(angle) * radius
        );
        cell.add(er);
      }

      return cell;
    };

    const createCell31 = () => { // Cell 31: Ciliated Epithelial Cell (섬모상피세포)
      const cell = new THREE.Group();

      // 세포체 (원주형)
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 3, 16),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      cell.add(body);

      // 핵 (타원형, 세포 중앙~하단)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.scale.set(1, 1.2, 1);
      nucleus.position.y = -0.5;
      cell.add(nucleus);

      // 섬모 (Cilia - 세포 상단에 많음, 점액 이동)
      for (let i = 0; i < 30; i++) {
        const cilium = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.02, 0.7, 6),
          new THREE.MeshPhongMaterial({
            color: 0xccffff,
            emissive: 0xaaddff,
            emissiveIntensity: 0.2,
            transparent: true,
            opacity: 0.85,
            shininess: 60
          })
        );
        const angle = (i / 30) * Math.PI * 2;
        const radius = Math.random() * 0.6;
        cilium.position.set(
          Math.cos(angle) * radius,
          1.85,
          Math.sin(angle) * radius
        );
        // 섬모가 약간 기울어진 모습
        cilium.rotation.x = (Math.random() - 0.5) * 0.4;
        cilium.rotation.z = (Math.random() - 0.5) * 0.4;
        cell.add(cilium);
      }

      // 기저소체 (Basal bodies - 섬모의 기저부)
      for (let i = 0; i < 15; i++) {
        const basalBody = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0x8899aa,
            emissive: 0x667788,
            emissiveIntensity: 0.15
          })
        );
        const angle = (i / 15) * Math.PI * 2;
        const radius = Math.random() * 0.55;
        basalBody.position.set(
          Math.cos(angle) * radius,
          1.35,
          Math.sin(angle) * radius
        );
        cell.add(basalBody);
      }

      // 미토콘드리아 (섬모 운동에 에너지 필요)
      for (let i = 0; i < 20; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.65;
        mito.position.set(
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 2.5,
          Math.sin(angle) * radius
        );
        cell.add(mito);
      }

      // 골지체
      for (let i = 0; i < 4; i++) {
        const golgi = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xddaa88,
            emissive: 0xcc9977,
            emissiveIntensity: 0.15
          })
        );
        golgi.scale.set(1.6, 0.5, 1.1);
        const angle = (i / 4) * Math.PI * 2;
        golgi.position.set(
          Math.cos(angle) * 0.5,
          0.3 + i * 0.3,
          Math.sin(angle) * 0.5
        );
        cell.add(golgi);
      }

      return cell;
    };

    const createCell32 = () => { // Cell 32: Goblet Cell (배상세포)
      const cell = new THREE.Group();

      // 세포체 하부 (좁은 기저부)
      const baseBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.6, 1.5, 16),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      baseBody.position.y = -1;
      cell.add(baseBody);

      // 세포체 상부 (넓은 배 모양 - 점액으로 팽창)
      const topBody = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.65,
          shininess: 50
        })
      );
      topBody.scale.set(1, 1.3, 1);
      topBody.position.y = 0.5;
      cell.add(topBody);

      // 핵 (납작하고 기저부에 위치)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 16, 16),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.scale.set(1.2, 0.6, 1);
      nucleus.position.y = -1.2;
      cell.add(nucleus);

      // 점액 과립 (Mucin granules - 많은 점액 소포)
      for (let i = 0; i < 25; i++) {
        const mucin = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 12, 12),
          new THREE.MeshPhongMaterial({
            color: 0xccffee,
            emissive: 0xaaddcc,
            emissiveIntensity: 0.2,
            transparent: true,
            opacity: 0.8,
            shininess: 80
          })
        );
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 1.0;
        mucin.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          0.3 + r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(mucin);
      }

      // 골지체 (점액 생산에 중요)
      for (let i = 0; i < 8; i++) {
        const golgi = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xddaa88,
            emissive: 0xcc9977,
            emissiveIntensity: 0.2
          })
        );
        golgi.scale.set(1.8, 0.5, 1.2);
        const angle = (i / 8) * Math.PI * 2;
        golgi.position.set(
          Math.cos(angle) * 0.4,
          -0.5 + (i % 4) * 0.3,
          Math.sin(angle) * 0.4
        );
        cell.add(golgi);
      }

      // 소포체 (단백질 합성)
      for (let i = 0; i < 10; i++) {
        const er = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 6, 6),
          new THREE.MeshPhongMaterial({
            color: 0xddaa99,
            emissive: 0xcc9988,
            emissiveIntensity: 0.1
          })
        );
        const angle = Math.random() * Math.PI * 2;
        const radius = 0.3 + Math.random() * 0.2;
        er.position.set(
          Math.cos(angle) * radius,
          -0.8 + Math.random() * 0.8,
          Math.sin(angle) * radius
        );
        cell.add(er);
      }

      // 미토콘드리아
      for (let i = 0; i < 8; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        const angle = Math.random() * Math.PI * 2;
        const radius = 0.35;
        mito.position.set(
          Math.cos(angle) * radius,
          -0.9 + Math.random() * 0.6,
          Math.sin(angle) * radius
        );
        cell.add(mito);
      }

      return cell;
    };

    const createCell33 = () => { // Cell 33: Keratinocyte (각질세포)
      const cell = new THREE.Group();

      // 세포체 (불규칙한 다각형 모양)
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      body.scale.set(1.2, 0.9, 1.1);
      cell.add(body);

      // 핵
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 각질 섬유 (Keratin filaments - 각질세포의 특징적 구조)
      for (let i = 0; i < 40; i++) {
        const keratinFilament = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6),
          new THREE.MeshPhongMaterial({
            color: 0xffccaa,
            emissive: 0xffbb99,
            emissiveIntensity: 0.15,
            transparent: true,
            opacity: 0.8
          })
        );
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 1.2;
        keratinFilament.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        keratinFilament.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );
        cell.add(keratinFilament);
      }

      // 데스모솜 (Desmosomes - 세포 간 결합 구조)
      for (let i = 0; i < 12; i++) {
        const desmosome = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 10, 10),
          new THREE.MeshPhongMaterial({
            color: 0x8899aa,
            emissive: 0x667788,
            emissiveIntensity: 0.2,
            shininess: 60
          })
        );
        const theta = (i / 12) * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = 1.35;
        desmosome.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(desmosome);
      }

      // 멜라닌 과립 (Melanin granules - 멜라닌 저장)
      for (let i = 0; i < 15; i++) {
        const melanin = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0x664422,
            emissive: 0x553311,
            emissiveIntensity: 0.15
          })
        );
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 1.1;
        melanin.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(melanin);
      }

      // 미토콘드리아
      for (let i = 0; i < 10; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 0.9;
        mito.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(mito);
      }

      return cell;
    };

    const createCell34 = () => { // Cell 34: Fibroblast (섬유아세포)
      const cell = new THREE.Group();

      // 세포체 (방추형, 불규칙한 모양)
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.3, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      body.scale.set(2, 0.8, 1);
      cell.add(body);

      // 핵 (타원형)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.scale.set(1.4, 1, 1);
      cell.add(nucleus);

      // 세포돌기 (Cytoplasmic processes - 여러 방향으로 뻗음)
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const process = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.05, 1.5, 8),
          new THREE.MeshPhongMaterial({
            color: 0xffddcc,
            transparent: true,
            opacity: 0.75,
            shininess: 45
          })
        );
        const elevation = (Math.random() - 0.5) * 0.8;
        process.position.set(
          Math.cos(angle) * 1.8,
          elevation,
          Math.sin(angle) * 1.2
        );
        process.rotation.z = angle;
        process.rotation.y = elevation * 0.5;
        cell.add(process);
      }

      // 골지체 (단백질 가공 - 콜라겐 생산)
      for (let i = 0; i < 6; i++) {
        const golgi = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xddaa88,
            emissive: 0xcc9977,
            emissiveIntensity: 0.2
          })
        );
        golgi.scale.set(1.8, 0.5, 1.2);
        golgi.position.set(
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 0.6,
          (Math.random() - 0.5) * 0.8
        );
        cell.add(golgi);
      }

      // 소포체 (콜라겐 합성)
      for (let i = 0; i < 15; i++) {
        const er = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 6, 6),
          new THREE.MeshPhongMaterial({
            color: 0xddaa99,
            emissive: 0xcc9988,
            emissiveIntensity: 0.15
          })
        );
        er.position.set(
          (Math.random() - 0.5) * 2.2,
          (Math.random() - 0.5) * 0.7,
          (Math.random() - 0.5) * 1
        );
        cell.add(er);
      }

      // 미토콘드리아
      for (let i = 0; i < 12; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        mito.position.set(
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 0.7,
          (Math.random() - 0.5) * 0.9
        );
        cell.add(mito);
      }

      return cell;
    };

    const createCell35 = () => { // Cell 35: Adipocyte (지방세포)
      const cell = new THREE.Group();

      // 큰 지방 방울 (세포의 대부분을 차지)
      const lipidDroplet = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xffffcc,
          transparent: true,
          opacity: 0.6,
          shininess: 80,
          emissive: 0xffff99,
          emissiveIntensity: 0.1
        })
      );
      cell.add(lipidDroplet);

      // 얇은 세포질 (지방 방울 주변을 얇게 감싸고 있음)
      const cytoplasm = new THREE.Mesh(
        new THREE.SphereGeometry(2.25, 32, 32),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.4,
          shininess: 50
        })
      );
      cell.add(cytoplasm);

      // 핵 (가장자리로 밀려남)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 16, 16),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      nucleus.scale.set(1.3, 0.8, 1);
      nucleus.position.set(2.0, 0, 0);
      cell.add(nucleus);

      // 미토콘드리아 (가장자리에 몰려있음)
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        const radius = 2.1;
        mito.position.set(
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 0.4,
          Math.sin(angle) * radius
        );
        cell.add(mito);
      }

      // 소포체 (가장자리)
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const er = new THREE.Mesh(
          new THREE.SphereGeometry(0.05, 6, 6),
          new THREE.MeshPhongMaterial({
            color: 0xddaa99,
            emissive: 0xcc9988,
            emissiveIntensity: 0.1
          })
        );
        const radius = 2.0 + Math.random() * 0.15;
        er.position.set(
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 0.6,
          Math.sin(angle) * radius
        );
        cell.add(er);
      }

      // 골지체 (핵 근처)
      for (let i = 0; i < 3; i++) {
        const golgi = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xddaa88,
            emissive: 0xcc9977,
            emissiveIntensity: 0.15
          })
        );
        golgi.scale.set(1.6, 0.5, 1.1);
        golgi.position.set(
          1.85 + (Math.random() - 0.5) * 0.2,
          (Math.random() - 0.5) * 0.3,
          (Math.random() - 0.5) * 0.3
        );
        cell.add(golgi);
      }

      return cell;
    };

    const createCell36 = () => { // Cell 36: Chondrocyte (연골세포)
      const cell = new THREE.Group();

      // 세포체 (구형)
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 24, 24),
        new THREE.MeshPhongMaterial({
          color: 0xeeffff,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      cell.add(body);

      // 핵
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 연골 기질 (Cartilage matrix - 세포 주변을 감싸고 있음)
      const matrix = new THREE.Mesh(
        new THREE.SphereGeometry(1.6, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0xccffff,
          transparent: true,
          opacity: 0.4,
          shininess: 60,
          emissive: 0xaaddee,
          emissiveIntensity: 0.1
        })
      );
      cell.add(matrix);

      // 골지체 (기질 생산)
      for (let i = 0; i < 5; i++) {
        const golgi = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xddaa88,
            emissive: 0xcc9977,
            emissiveIntensity: 0.2
          })
        );
        golgi.scale.set(1.8, 0.5, 1.2);
        const angle = (i / 5) * Math.PI * 2;
        const radius = 0.5;
        golgi.position.set(
          Math.cos(angle) * radius,
          (i - 2) * 0.2,
          Math.sin(angle) * radius
        );
        cell.add(golgi);
      }

      // 소포체 (콜라겐 및 프로테오글리칸 합성)
      for (let i = 0; i < 12; i++) {
        const er = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 6, 6),
          new THREE.MeshPhongMaterial({
            color: 0xddaa99,
            emissive: 0xcc9988,
            emissiveIntensity: 0.15
          })
        );
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 0.9;
        er.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(er);
      }

      // 미토콘드리아
      for (let i = 0; i < 10; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 0.9;
        mito.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(mito);
      }

      return cell;
    };

    const createCell37 = () => { // Cell 37: Osteoblast (골아세포)
      const cell = new THREE.Group();

      // 세포체 (입방형~불규칙한 형태)
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.3, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0xffeedd,
          transparent: true,
          opacity: 0.7,
          shininess: 50
        })
      );
      body.scale.set(1.1, 1, 1.2);
      cell.add(body);

      // 핵 (크고 활발함)
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 20, 20),
        new THREE.MeshPhongMaterial({
          color: 0x6655aa,
          transparent: true,
          opacity: 0.85,
          shininess: 50
        })
      );
      cell.add(nucleus);

      // 골지체 (매우 발달 - 골기질 분비)
      for (let i = 0; i < 8; i++) {
        const golgi = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xddaa88,
            emissive: 0xcc9977,
            emissiveIntensity: 0.25
          })
        );
        golgi.scale.set(1.8, 0.5, 1.2);
        const theta = (i / 8) * Math.PI * 2;
        const phi = Math.PI / 3;
        const r = 0.7;
        golgi.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi),
          r * Math.sin(phi) * Math.sin(theta)
        );
        cell.add(golgi);
      }

      // 소포체 (발달 - 골기질 단백질 합성)
      for (let i = 0; i < 18; i++) {
        const er = new THREE.Mesh(
          new THREE.SphereGeometry(0.07, 6, 6),
          new THREE.MeshPhongMaterial({
            color: 0xddaa99,
            emissive: 0xcc9988,
            emissiveIntensity: 0.15
          })
        );
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 1.0;
        er.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(er);
      }

      // 미토콘드리아 (많음 - 골기질 분비에 에너지 필요)
      for (let i = 0; i < 15; i++) {
        const mito = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xff9966,
            emissive: 0xff7744,
            emissiveIntensity: 0.2
          })
        );
        mito.scale.set(1.5, 0.8, 0.8);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 1.0;
        mito.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(mito);
      }

      // 분비 소포 (골기질 분비)
      for (let i = 0; i < 10; i++) {
        const vesicle = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshPhongMaterial({
            color: 0xccddee,
            emissive: 0xaaccdd,
            emissiveIntensity: 0.2,
            transparent: true,
            opacity: 0.8
          })
        );
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = 1.0 + Math.random() * 0.2;
        vesicle.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
        cell.add(vesicle);
      }

      return cell;
    };

    const createCell38 = () => { // 격자 구체
      const cell = new THREE.Group();
      const radius = 1.5;
      for (let i = 0; i < 8; i++) {
        const circle = new THREE.Mesh(
          new THREE.TorusGeometry(radius * Math.sin((i / 8) * Math.PI), 0.05, 16, 32),
          new THREE.MeshPhongMaterial({ color: 0x66bb6a })
        );
        circle.rotation.x = Math.PI / 2;
        circle.position.y = radius * Math.cos((i / 8) * Math.PI) - radius / 2;
        cell.add(circle);
      }
      return cell;
    };

    const createCell39 = () => { // 얼음 결정
      const cell = new THREE.Group();
      const material = new THREE.MeshPhongMaterial({ color: 0x80deea, shininess: 90, transparent: true, opacity: 0.8 });
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.05, 2.5, 6), material);
        branch.position.set(Math.cos(angle) * 0.8, Math.sin(angle) * 0.8, 0);
        branch.rotation.z = angle - Math.PI / 2;
        cell.add(branch);
        
        for (let j = 0; j < 3; j++) {
          const subBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.02, 0.6, 6), material);
          subBranch.position.set(Math.cos(angle) * (1 + j * 0.4), Math.sin(angle) * (1 + j * 0.4), 0);
          subBranch.rotation.z = angle - Math.PI / 2 + Math.PI / 4;
          cell.add(subBranch);
        }
      }
      return cell;
    };

    const createCell40 = () => { // 가시 폭탄
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xff7043, shininess: 70 })
      );
      cell.add(body);
      for (let i = 0; i < 20; i++) {
        const phi = Math.acos(-1 + (2 * i) / 20);
        const theta = Math.sqrt(20 * Math.PI) * phi;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.15, 0.8, 8),
          new THREE.MeshPhongMaterial({ color: 0xff8a65 })
        );
        spike.position.set(
          Math.sin(phi) * Math.cos(theta) * 1.5,
          Math.cos(phi) * 1.5,
          Math.sin(phi) * Math.sin(theta) * 1.5
        );
        spike.lookAt(
          Math.sin(phi) * Math.cos(theta) * 3,
          Math.cos(phi) * 3,
          Math.sin(phi) * Math.sin(theta) * 3
        );
        cell.add(spike);
      }
      return cell;
    };

    const createCell41 = () => { // 나비
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 2, 16),
        new THREE.MeshPhongMaterial({ color: 0x4a148c })
      );
      cell.add(body);
      
      for (let side = -1; side <= 1; side += 2) {
        const wing1 = new THREE.Mesh(
          new THREE.SphereGeometry(1, 32, 32),
          new THREE.MeshPhongMaterial({ color: 0xce93d8, shininess: 60 })
        );
        wing1.scale.set(1.5, 1.8, 0.2);
        wing1.position.set(side * 1.2, 0.5, 0);
        cell.add(wing1);
        
        const wing2 = new THREE.Mesh(
          new THREE.SphereGeometry(0.8, 32, 32),
          new THREE.MeshPhongMaterial({ color: 0xba68c8, shininess: 60 })
        );
        wing2.scale.set(1.2, 1.5, 0.2);
        wing2.position.set(side * 1, -0.8, 0);
        cell.add(wing2);
      }
      return cell;
    };

    const createCell42 = () => { // 렌즈
      const cell = new THREE.Group();
      const lens1 = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x42a5f5, shininess: 80, transparent: true, opacity: 0.7 })
      );
      lens1.scale.set(1, 0.4, 1);
      lens1.position.y = 0.3;
      cell.add(lens1);
      
      const lens2 = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x1e88e5, shininess: 80, transparent: true, opacity: 0.7 })
      );
      lens2.scale.set(1, 0.4, 1);
      lens2.position.y = -0.3;
      cell.add(lens2);
      return cell;
    };

    const createCell43 = () => { // 볼트
      const cell = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 3, 32),
        new THREE.MeshPhongMaterial({ color: 0x757575, shininess: 90 })
      );
      cell.add(shaft);
      
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 0.4, 6),
        new THREE.MeshPhongMaterial({ color: 0x9e9e9e, shininess: 90 })
      );
      head.position.y = 1.7;
      cell.add(head);
      
      for (let i = 0; i < 8; i++) {
        const thread = new THREE.Mesh(
          new THREE.TorusGeometry(0.45, 0.08, 16, 32),
          new THREE.MeshPhongMaterial({ color: 0x616161 })
        );
        thread.rotation.x = Math.PI / 2;
        thread.position.y = -1 + i * 0.3;
        cell.add(thread);
      }
      return cell;
    };

    const createCell44 = () => { // 매듭
      const cell = new THREE.Group();
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 1.5),
        new THREE.Vector3(1.5, 0, 0),
        new THREE.Vector3(0, 0, -1.5),
        new THREE.Vector3(-1.5, 0, 0),
        new THREE.Vector3(0, 1.5, 0),
        new THREE.Vector3(0, 0, 1.5)
      ], true);
      
      const geometry = new THREE.TubeGeometry(curve, 64, 0.3, 16, true);
      const material = new THREE.MeshPhongMaterial({ color: 0xf06292, shininess: 70 });
      const knot = new THREE.Mesh(geometry, material);
      cell.add(knot);
      return cell;
    };

    const createCell45 = () => { // 스파이럴 타워
      const cell = new THREE.Group();
      for (let i = 0; i < 15; i++) {
        const angle = (i / 15) * Math.PI * 4;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.4, 0.4),
          new THREE.MeshPhongMaterial({ color: 0x7e57c2, shininess: 70 })
        );
        box.position.set(
          Math.cos(angle) * (1.5 - i * 0.05),
          i * 0.3 - 2,
          Math.sin(angle) * (1.5 - i * 0.05)
        );
        cell.add(box);
      }
      return cell;
    };

    const createCell46 = () => { // 하트
      const cell = new THREE.Group();
      const heartShape = new THREE.Shape();
      heartShape.moveTo(0, 0.8);
      heartShape.bezierCurveTo(0, 1.2, -0.6, 1.2, -0.6, 0.8);
      heartShape.bezierCurveTo(-0.6, 0.4, -0.6, 0.2, 0, -0.6);
      heartShape.bezierCurveTo(0.6, 0.2, 0.6, 0.4, 0.6, 0.8);
      heartShape.bezierCurveTo(0.6, 1.2, 0, 1.2, 0, 0.8);
      
      const extrudeSettings = { depth: 0.6, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1 };
      const geometry = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
      const heart = new THREE.Mesh(
        geometry,
        new THREE.MeshPhongMaterial({ color: 0xec407a, shininess: 70 })
      );
      heart.scale.set(1.5, 1.5, 1.5);
      cell.add(heart);
      return cell;
    };

    const createCell47 = () => { // 곡선 빔
      const cell = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-2, 0, 0),
          new THREE.Vector3(0, 2 - i * 0.8, 0),
          new THREE.Vector3(2, 0, 0)
        );
        const geometry = new THREE.TubeGeometry(curve, 20, 0.15, 8, false);
        const beam = new THREE.Mesh(
          geometry,
          new THREE.MeshPhongMaterial({ color: 0xffb74d - i * 0x111111 })
        );
        beam.rotation.z = (i * Math.PI) / 5;
        cell.add(beam);
      }
      return cell;
    };

    const createCell48 = () => { // 반구 조합
      const cell = new THREE.Group();
      const colors = [0xff5252, 0xffa726, 0xffee58, 0x66bb6a];
      for (let i = 0; i < 4; i++) {
        const hemisphere = new THREE.Mesh(
          new THREE.SphereGeometry(1.2, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshPhongMaterial({ color: colors[i], shininess: 70 })
        );
        hemisphere.rotation.z = (i * Math.PI) / 2;
        cell.add(hemisphere);
      }
      return cell;
    };

    const createCell49 = () => { // 원뿔 다발
      const cell = new THREE.Group();
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.3, 2, 16),
          new THREE.MeshPhongMaterial({ color: 0x29b6f6, shininess: 70 })
        );
        cone.position.set(Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, 0);
        cone.rotation.z = angle - Math.PI / 2;
        cell.add(cone);
      }
      return cell;
    };

    const createCell50 = () => { // 팔각 스타
      const cell = new THREE.Group();
      const center = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 0.4, 8),
        new THREE.MeshPhongMaterial({ color: 0xffd740, shininess: 80 })
      );
      center.rotation.x = Math.PI / 2;
      cell.add(center);
      
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const point = new THREE.Mesh(
          new THREE.ConeGeometry(0.3, 1.5, 8),
          new THREE.MeshPhongMaterial({ color: 0xffeb3b })
        );
        point.position.set(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0);
        point.rotation.z = angle - Math.PI / 2;
        cell.add(point);
      }
      return cell;
    };

    const createCell51 = () => { // 종
      const cell = new THREE.Group();
      const bell = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 0.5, 2, 32),
        new THREE.MeshPhongMaterial({ color: 0xffa726, shininess: 80 })
      );
      bell.position.y = 0.5;
      cell.add(bell);
      
      const clapper = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 16, 16),
        new THREE.MeshPhongMaterial({ color: 0xff6f00 })
      );
      clapper.position.y = -0.5;
      cell.add(clapper);
      
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 16, 16),
        new THREE.MeshPhongMaterial({ color: 0xffb74d })
      );
      top.position.y = 1.8;
      cell.add(top);
      return cell;
    };

    const createCell52 = () => { // 나선 계단
      const cell = new THREE.Group();
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 0.2, 0.4),
          new THREE.MeshPhongMaterial({ color: 0x5c6bc0 })
        );
        step.position.set(Math.cos(angle) * 1.2, i * 0.3 - 1.5, Math.sin(angle) * 1.2);
        step.rotation.y = angle;
        cell.add(step);
      }
      return cell;
    };

    const createCell53 = () => { // 방패
      const cell = new THREE.Group();
      const shield = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x1976d2, shininess: 90 })
      );
      shield.scale.set(1.2, 1.5, 0.3);
      cell.add(shield);
      
      const emblem = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xffd700, shininess: 90 })
      );
      emblem.position.z = 0.5;
      cell.add(emblem);
      return cell;
    };

    const createCell54 = () => { // 꽃잎 링
      const cell = new THREE.Group();
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const petal = new THREE.Mesh(
          new THREE.SphereGeometry(0.5, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0xf48fb1 })
        );
        petal.scale.set(0.5, 1.2, 0.3);
        petal.position.set(Math.cos(angle) * 1.8, Math.sin(angle) * 1.8, 0);
        petal.rotation.z = angle;
        cell.add(petal);
      }
      
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xffeb3b })
      );
      cell.add(center);
      return cell;
    };

    const createCell55 = () => { // 쌍둥이 구
      const cell = new THREE.Group();
      const sphere1 = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x26a69a, shininess: 70 })
      );
      sphere1.position.x = -0.8;
      cell.add(sphere1);
      
      const sphere2 = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x80cbc4, shininess: 70 })
      );
      sphere2.position.x = 0.8;
      cell.add(sphere2);
      
      const connector = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 1.6, 16),
        new THREE.MeshPhongMaterial({ color: 0x4db6ac })
      );
      connector.rotation.z = Math.PI / 2;
      cell.add(connector);
      return cell;
    };

    const createCell56 = () => { // 번개
      const cell = new THREE.Group();
      const points = [
        new THREE.Vector3(0, 2, 0),
        new THREE.Vector3(0.5, 1, 0),
        new THREE.Vector3(0, 0.5, 0),
        new THREE.Vector3(0.3, 0, 0),
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(-0.3, -1.5, 0),
        new THREE.Vector3(0, -2, 0)
      ];
      
      for (let i = 0; i < points.length - 1; i++) {
        const direction = new THREE.Vector3().subVectors(points[i + 1], points[i]);
        const length = direction.length();
        const segment = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.2, length, 8),
          new THREE.MeshPhongMaterial({ color: 0xffeb3b, emissive: 0xfdd835, emissiveIntensity: 0.5 })
        );
        segment.position.copy(points[i]).add(direction.multiplyScalar(0.5));
        segment.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
        cell.add(segment);
      }
      return cell;
    };

    const createCell57 = () => { // 페트리 접시
      const cell = new THREE.Group();
      const dish = new THREE.Mesh(
        new THREE.CylinderGeometry(1.8, 1.5, 0.4, 32),
        new THREE.MeshPhongMaterial({ color: 0xb0bec5, shininess: 90, transparent: true, opacity: 0.6 })
      );
      cell.add(dish);
      
      for (let i = 0; i < 12; i++) {
        const colony = new THREE.Mesh(
          new THREE.SphereGeometry(0.2 + Math.random() * 0.3, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0x4caf50 })
        );
        colony.position.set(
          (Math.random() - 0.5) * 2.5,
          0,
          (Math.random() - 0.5) * 2.5
        );
        cell.add(colony);
      }
      return cell;
    };

    const createCell58 = () => { // 물방울
      const cell = new THREE.Group();
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 32, 32),
        new THREE.MeshPhongMaterial({ 
          color: 0x03a9f4, 
          shininess: 100, 
          transparent: true, 
          opacity: 0.8,
          emissive: 0x0288d1,
          emissiveIntensity: 0.2
        })
      );
      drop.scale.set(1, 1.4, 1);
      drop.position.y = -0.2;
      cell.add(drop);
      
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.4, 0.8, 16),
        new THREE.MeshPhongMaterial({ color: 0x29b6f6, transparent: true, opacity: 0.8 })
      );
      tip.position.y = 1.2;
      cell.add(tip);
      return cell;
    };

    const createCell59 = () => { // 사면체 집합
      const cell = new THREE.Group();
      const colors = [0xff6b6b, 0x4ecdc4, 0xffe66d, 0x95e1d3];
      for (let i = 0; i < 4; i++) {
        const tetra = new THREE.Mesh(
          new THREE.TetrahedronGeometry(0.8),
          new THREE.MeshPhongMaterial({ color: colors[i], shininess: 70 })
        );
        const angle = (i / 4) * Math.PI * 2;
        tetra.position.set(Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, 0);
        tetra.rotation.x = i * 0.5;
        tetra.rotation.y = i * 0.7;
        cell.add(tetra);
      }
      return cell;
    };

    const createCell60 = () => { // 고리 체인
      const cell = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.6, 0.15, 16, 32),
          new THREE.MeshPhongMaterial({ color: 0xbdbdbd - i * 0x101010 })
        );
        ring.position.y = i * 0.5 - 1;
        ring.rotation.x = i * 0.3;
        cell.add(ring);
      }
      return cell;
    };

    const createCell61 = () => { // 나선형 원반
      const cell = new THREE.Group();
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * Math.PI * 6;
        const radius = 0.5 + (i / 20) * 1;
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.15, 0.1, 16),
          new THREE.MeshPhongMaterial({ color: 0x7986cb })
        );
        disc.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
        disc.rotation.x = Math.PI / 2;
        cell.add(disc);
      }
      return cell;
    };

    const createCell62 = () => { // 크로스 스타
      const cell = new THREE.Group();
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xffd54f })
      );
      cell.add(center);
      
      const axes = [
        [1, 0, 0], [-1, 0, 0],
        [0, 1, 0], [0, -1, 0],
        [0, 0, 1], [0, 0, -1],
        [1, 1, 0], [-1, -1, 0],
        [1, -1, 0], [-1, 1, 0],
        [1, 0, 1], [-1, 0, -1]
      ];
      
      axes.forEach(axis => {
        const ray = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.02, 1.5, 8),
          new THREE.MeshPhongMaterial({ color: 0xffee58 })
        );
        const direction = new THREE.Vector3(...axis).normalize();
        ray.position.copy(direction.multiplyScalar(0.75));
        ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
        cell.add(ray);
      });
      return cell;
    };

    const createCell63 = () => { // 파도
      const cell = new THREE.Group();
      for (let i = 0; i < 8; i++) {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-2, Math.sin(i * 0.5) * 0.5, i * 0.3 - 1.2),
          new THREE.Vector3(0, Math.sin(i * 0.5 + 1) * 0.8, i * 0.3 - 1.2),
          new THREE.Vector3(2, Math.sin(i * 0.5 + 2) * 0.5, i * 0.3 - 1.2)
        );
        const geometry = new THREE.TubeGeometry(curve, 20, 0.1, 8, false);
        const wave = new THREE.Mesh(
          geometry,
          new THREE.MeshPhongMaterial({ color: 0x4dd0e1 })
        );
        cell.add(wave);
      }
      return cell;
    };

    const createCell64 = () => { // 원자 모델
      const cell = new THREE.Group();
      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xff5252, shininess: 80 })
      );
      cell.add(nucleus);
      
      for (let i = 0; i < 3; i++) {
        const orbit = new THREE.Mesh(
          new THREE.TorusGeometry(1.5, 0.05, 16, 64),
          new THREE.MeshPhongMaterial({ color: 0x42a5f5 })
        );
        orbit.rotation.x = Math.PI / 2;
        orbit.rotation.y = (i / 3) * Math.PI;
        cell.add(orbit);
        
        const electron = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0x64b5f6 })
        );
        const angle = (i / 3) * Math.PI * 2;
        electron.position.set(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0);
        cell.add(electron);
      }
      return cell;
    };

    // 64가지 세포 생성 함수 배열
    const cellCreators = [
      createCell1, createCell2, createCell3, createCell4,
      createCell5, createCell6, createCell7, createCell8,
      createCell9, createCell10, createCell11, createCell12,
      createCell13, createCell14, createCell15, createCell16,
      createCell17, createCell18, createCell19, createCell20,
      createCell21, createCell22, createCell23, createCell24,
      createCell25, createCell26, createCell27, createCell28,
      createCell29, createCell30, createCell31, createCell32,
      createCell33, createCell34, createCell35, createCell36,
      createCell37, createCell38, createCell39, createCell40,
      createCell41, createCell42, createCell43, createCell44,
      createCell45, createCell46, createCell47, createCell48,
      createCell49, createCell50, createCell51, createCell52,
      createCell53, createCell54, createCell55, createCell56,
      createCell57, createCell58, createCell59, createCell60,
      createCell61, createCell62, createCell63, createCell64
    ];

    const cellNames = [
      '적혈구', '호중구', '림프구', '단핵구',
      '호산구', '호염기구', '혈소판', '대식세포',
      '비만세포', '수지상세포', 'T세포', 'B세포',
      'NK세포', '플라즈마세포', '호중구 전구세포', '기억 T세포',
      '뉴런', '별아교세포', '소교세포', '희돌기교세포',
      '슈반세포', '상의세포', '감각뉴런', '운동뉴런',
      '골격근세포', '심근세포', '평활근세포', '편평상피세포',
      '입방상피세포', '원주상피세포', '섬모상피세포', '배상세포',
      '케라틴세포', '섬유아세포', '지방세포', '골세포',
      '연골세포', '파골세포', '조골세포', '난자',
      '정자', '세르톨리세포', '라이디히세포', '난포세포',
      '황체세포', '베타세포', '알파세포', '갑상선여포세포',
      '부신수질세포', '뇌하수체세포', '간세포', '위벽세포',
      '주세포', '판네트세포', '내피세포', '멜라닌세포',
      '줄기세포', '식물세포', '효모', '대장균',
      '구균', '나선균', '아메바', '짚신벌레'
    ];

    // 세포 설명 데이터
    const cellDescriptions = {
      0: { name: '적혈구 (Red Blood Cell)', desc: '산소를 운반하는 세포입니다. 가운데가 오목한 원반 모양으로 표면적을 넓혀 효율적으로 산소를 운반합니다.', type: '혈액세포', size: '7-8μm' },
      1: { name: '호중구 (Neutrophil)', desc: '세균을 잡아먹는 백혈구입니다. 다엽 핵을 가지고 있으며 감염 부위로 가장 먼저 달려갑니다.', type: '혈액세포', size: '12-15μm' },
      2: { name: '림프구 (Lymphocyte)', desc: '면역 반응의 핵심 세포입니다. 큰 핵과 적은 세포질이 특징이며 항체를 만듭니다.', type: '혈액세포', size: '7-10μm' },
      3: { name: '단핵구 (Monocyte)', desc: '큰 신장 모양의 핵을 가진 백혈구입니다. 조직으로 이동하여 대식세포로 변합니다.', type: '혈액세포', size: '15-20μm' },
      4: { name: '호산구 (Eosinophil)', desc: '기생충과 알레르기 반응에 관여합니다. 이중엽 핵과 붉은 과립이 특징입니다.', type: '혈액세포', size: '12-15μm' },
      5: { name: '호염기구 (Basophil)', desc: '알레르기와 염증 반응에 관여합니다. 큰 보라색 과립을 가지고 있습니다.', type: '혈액세포', size: '10-14μm' },
      6: { name: '혈소판 (Platelet)', desc: '혈액 응고를 담당하는 작은 세포 조각입니다. 상처 부위에 모여 출혈을 막습니다.', type: '혈액세포', size: '2-4μm' },
      7: { name: '대식세포 (Macrophage)', desc: '세균과 죽은 세포를 잡아먹는 청소부입니다. 불규칙한 형태로 변하며 이물질을 포식합니다.', type: '면역세포', size: '15-25μm' },
      8: { name: '비만세포 (Mast Cell)', desc: '알레르기 반응의 주역입니다. 과립 안에 히스타민을 저장하고 있습니다.', type: '면역세포', size: '10-15μm' },
      9: { name: '수지상세포 (Dendritic Cell)', desc: '항원을 T세포에 전달하는 전령사입니다. 나뭇가지 같은 돌기가 특징입니다.', type: '면역세포', size: '10-20μm' },
      10: { name: 'T세포 (T Cell)', desc: '세포성 면역을 담당합니다. 감염된 세포를 직접 공격하거나 다른 면역세포를 돕습니다.', type: '면역세포', size: '7-10μm' },
      11: { name: 'B세포 (B Cell)', desc: '항체를 생성하는 면역세포입니다. 체액성 면역의 핵심 역할을 합니다.', type: '면역세포', size: '7-10μm' },
      12: { name: 'NK세포 (Natural Killer)', desc: '바이러스 감염 세포와 암세포를 파괴합니다. 큰 과립을 가진 림프구입니다.', type: '면역세포', size: '12-15μm' },
      13: { name: '플라즈마세포 (Plasma Cell)', desc: 'B세포가 분화한 항체 공장입니다. 대량의 항체를 생산합니다.', type: '면역세포', size: '10-20μm' },
      14: { name: '호중구 전구세포 (Myeloblast)', desc: '골수에서 호중구로 분화하는 미성숙 세포입니다.', type: '혈액세포', size: '12-18μm' },
      15: { name: '기억 T세포 (Memory T Cell)', desc: '과거 감염을 기억하여 빠른 면역 반응을 가능하게 합니다.', type: '면역세포', size: '7-10μm' },
      16: { name: '뉴런 (Neuron)', desc: '신경 신호를 전달하는 세포입니다. 축삭과 수상돌기로 다른 뉴런과 연결됩니다.', type: '신경세포', size: '100μm+' },
      17: { name: '별아교세포 (Astrocyte)', desc: '별 모양의 교세포입니다. 뉴런에 영양을 공급하고 혈액-뇌 장벽을 형성합니다.', type: '신경세포', size: '40-80μm' },
      18: { name: '소교세포 (Microglia)', desc: '뇌의 면역세포입니다. 죽은 뉴런과 이물질을 제거합니다.', type: '신경세포', size: '5-20μm' },
      19: { name: '희돌기교세포 (Oligodendrocyte)', desc: '중추신경계에서 수초를 형성합니다. 신경 신호 전달 속도를 높입니다.', type: '신경세포', size: '20-40μm' },
      20: { name: '슈반세포 (Schwann Cell)', desc: '말초신경계의 수초를 형성합니다. 신경 재생을 돕습니다.', type: '신경세포', size: '100μm+' },
      21: { name: '상의세포 (Ependymal Cell)', desc: '뇌실을 덮고 있는 섬모 세포입니다. 뇌척수액 순환을 돕습니다.', type: '신경세포', size: '8-10μm' },
      22: { name: '감각뉴런 (Sensory Neuron)', desc: '감각 정보를 중추신경계로 전달합니다.', type: '신경세포', size: '100μm+' },
      23: { name: '운동뉴런 (Motor Neuron)', desc: '근육에 운동 명령을 전달합니다. 척수에서 근육까지 길게 뻗어있습니다.', type: '신경세포', size: '100μm+' },
      24: { name: '골격근세포 (Skeletal Muscle)', desc: '의지대로 움직이는 근육입니다. 줄무늬와 여러 핵이 특징입니다.', type: '근육세포', size: '100μm+' },
      25: { name: '심근세포 (Cardiac Muscle)', desc: '심장 근육입니다. 분지된 형태로 서로 연결되어 동시에 수축합니다.', type: '근육세포', size: '100-150μm' },
      26: { name: '평활근세포 (Smooth Muscle)', desc: '자율신경이 조절하는 근육입니다. 방추형 모양으로 내장 기관에 있습니다.', type: '근육세포', size: '20-500μm' },
      27: { name: '편평상피세포 (Squamous)', desc: '납작한 형태로 물질 교환이 쉽습니다. 폐포와 혈관 내벽을 구성합니다.', type: '상피세포', size: '5-10μm' },
      28: { name: '입방상피세포 (Cuboidal)', desc: '육면체 모양입니다. 분비와 흡수 기능을 합니다.', type: '상피세포', size: '10-15μm' },
      29: { name: '원주상피세포 (Columnar)', desc: '기둥 모양의 상피세포입니다. 소화관과 기도를 덮고 있습니다.', type: '상피세포', size: '20-30μm' },
      30: { name: '섬모상피세포 (Ciliated)', desc: '표면에 섬모가 있어 점액을 이동시킵니다. 기도를 청소합니다.', type: '상피세포', size: '20-30μm' },
      31: { name: '배상세포 (Goblet Cell)', desc: '점액을 분비하는 컵 모양 세포입니다. 기도와 소화관을 보호합니다.', type: '상피세포', size: '20-30μm' },
      32: { name: '케라틴세포 (Keratinocyte)', desc: '피부의 주요 세포입니다. 케라틴을 생산하여 피부를 보호합니다.', type: '상피세포', size: '30-40μm' },
      33: { name: '섬유아세포 (Fibroblast)', desc: '결합조직을 만듭니다. 콜라겐을 생산하여 조직을 지지합니다.', type: '결합조직', size: '20-50μm' },
      34: { name: '지방세포 (Adipocyte)', desc: '지방을 저장합니다. 큰 지방 방울이 핵을 한쪽으로 밀어냅니다.', type: '결합조직', size: '50-150μm' },
      35: { name: '골세포 (Osteocyte)', desc: '뼈 조직 안에 있는 세포입니다. 별 모양의 돌기로 영양을 교환합니다.', type: '결합조직', size: '10-20μm' },
      36: { name: '연골세포 (Chondrocyte)', desc: '연골을 만드는 세포입니다. 둥근 형태로 연골 기질 안에 있습니다.', type: '결합조직', size: '10-30μm' },
      37: { name: '파골세포 (Osteoclast)', desc: '뼈를 흡수하는 거대 세포입니다. 여러 개의 핵을 가집니다.', type: '결합조직', size: '100μm+' },
      38: { name: '조골세포 (Osteoblast)', desc: '새로운 뼈를 만듭니다. 골세포로 분화합니다.', type: '결합조직', size: '20-30μm' },
      39: { name: '난자 (Egg Cell)', desc: '인체에서 가장 큰 세포입니다. 투명한 핵과 많은 영양분을 가지고 있습니다.', type: '생식세포', size: '100μm' },
      40: { name: '정자 (Sperm Cell)', desc: '머리, 중편, 꼬리로 구성됩니다. 편모로 헤엄쳐 난자를 찾아갑니다.', type: '생식세포', size: '60μm' },
      41: { name: '세르톨리세포 (Sertoli Cell)', desc: '정자 생성을 돕는 지지 세포입니다. 혈액-고환 장벽을 형성합니다.', type: '생식세포', size: '40-50μm' },
      42: { name: '라이디히세포 (Leydig Cell)', desc: '테스토스테론을 분비합니다. 고환의 간질 조직에 있습니다.', type: '생식세포', size: '15-20μm' },
      43: { name: '난포세포 (Follicle Cell)', desc: '난자를 둘러싸고 영양을 공급합니다.', type: '생식세포', size: '10-15μm' },
      44: { name: '황체세포 (Luteal Cell)', desc: '프로게스테론을 분비합니다. 노란 지방 방울이 특징입니다.', type: '생식세포', size: '20-30μm' },
      45: { name: '베타세포 (Beta Cell)', desc: '췌장에서 인슐린을 분비합니다. 혈당을 낮추는 역할을 합니다.', type: '내분비세포', size: '10-15μm' },
      46: { name: '알파세포 (Alpha Cell)', desc: '글루카곤을 분비하여 혈당을 높입니다.', type: '내분비세포', size: '10-15μm' },
      47: { name: '갑상선여포세포 (Thyroid)', desc: '갑상선 호르몬을 생산합니다. 대사율을 조절합니다.', type: '내분비세포', size: '10-20μm' },
      48: { name: '부신수질세포 (Chromaffin)', desc: '아드레날린을 분비합니다. 스트레스 반응을 일으킵니다.', type: '내분비세포', size: '10-20μm' },
      49: { name: '뇌하수체세포 (Pituitary)', desc: '다양한 호르몬을 분비하는 내분비의 중추입니다.', type: '내분비세포', size: '10-20μm' },
      50: { name: '간세포 (Hepatocyte)', desc: '간의 주요 세포입니다. 대사, 해독, 담즙 생성 등 다양한 기능을 합니다.', type: '소화기계', size: '20-30μm' },
      51: { name: '위벽세포 (Parietal Cell)', desc: '위산(HCl)을 분비합니다. 음식물 소화를 돕습니다.', type: '소화기계', size: '20-25μm' },
      52: { name: '주세포 (Chief Cell)', desc: '펩시노겐을 분비합니다. 단백질 소화 효소의 전구체입니다.', type: '소화기계', size: '15-20μm' },
      53: { name: '판네트세포 (Paneth Cell)', desc: '장에서 항균 물질을 분비합니다. 장내 세균을 조절합니다.', type: '소화기계', size: '20-25μm' },
      54: { name: '내피세포 (Endothelial Cell)', desc: '혈관 내벽을 구성합니다. 혈액과 조직 사이의 물질 교환을 조절합니다.', type: '특수세포', size: '10-30μm' },
      55: { name: '멜라닌세포 (Melanocyte)', desc: '피부색을 결정하는 멜라닌을 생산합니다. 가지 모양의 돌기가 특징입니다.', type: '특수세포', size: '7-10μm' },
      56: { name: '줄기세포 (Stem Cell)', desc: '다양한 세포로 분화할 수 있습니다. 조직 재생의 핵심입니다.', type: '특수세포', size: '10-15μm' },
      57: { name: '식물세포 (Plant Cell)', desc: '세포벽, 엽록체, 큰 액포가 특징입니다. 광합성을 합니다.', type: '식물세포', size: '10-100μm' },
      58: { name: '효모 (Yeast)', desc: '단세포 진핵생물입니다. 출아법으로 번식하며 발효에 이용됩니다.', type: '미생물', size: '3-5μm' },
      59: { name: '대장균 (E. coli)', desc: '막대 모양의 세균입니다. 장내 미생물로 비타민 K를 생산합니다.', type: '미생물', size: '2μm' },
      60: { name: '구균 (Coccus)', desc: '구형의 세균입니다. 단독 또는 사슬 형태로 존재합니다.', type: '미생물', size: '0.5-1μm' },
      61: { name: '나선균 (Spirillum)', desc: '나선 모양의 세균입니다. 편모로 회전하며 이동합니다.', type: '미생물', size: '6-15μm' },
      62: { name: '아메바 (Amoeba)', desc: '위족으로 이동하고 먹이를 잡습니다. 불규칙한 형태가 특징입니다.', type: '원생생물', size: '250-750μm' },
      63: { name: '짚신벌레 (Paramecium)', desc: '슬리퍼 모양의 섬모충입니다. 온몸의 섬모로 빠르게 헤엄칩니다.', type: '원생생물', size: '50-300μm' }
    };

    // 격자로 배치
    let cellIndex = 0;
    const initialScale = calculateCellScale(); // 초기 스케일 계산
    
    for (let row = 0; row < gridRows; row++) {
      for (let col = 0; col < gridCols; col++) {
        const cell = cellCreators[cellIndex]();
        
        const x = startX + col * cellSpacing;
        const y = startY - row * cellSpacing + 2.5; // 세포를 격자 중심에서 위로 2.5 단위 올림
        cell.position.set(x, y, 0);
        
        // 화면 크기에 따른 스케일 적용
        cell.scale.set(initialScale, initialScale, initialScale);
        
        cell.userData = {
          gridX: x,
          gridY: startY - row * cellSpacing, // 원래 격자 중심 Y (버튼용)
          originalCellY: y, // 세포의 실제 Y
          index: cellIndex,
          floatOffset: cellIndex * 0.5,
          rotSpeed: 0.003 + Math.random() * 0.004, // 회전 속도 3배 증가
          name: cellNames[cellIndex],
          description: cellDescriptions[cellIndex]
        };

        cells.push(cell);
        cellInfo.push({ name: cell.userData.name, object: cell, index: cellIndex });
        scene.add(cell);
        
        cellIndex++;
      }
    }

    cellsRef.current = cellInfo;
    setCellsList(cellInfo);

    // ===========================================
    // 마우스 이벤트 핸들러 - 2D 뷰 스타일
    // ===========================================

    // Raycaster for cell clicking
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onMouseClick = (event) => {
      if (event.target.tagName === 'BUTTON') return;
      if (isDraggingRef.current) return; // 드래그 중이면 클릭 무시

      const rect = containerRef.current.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(cells, true);

      if (intersects.length > 0) {
        let clickedCell = intersects[0].object;
        while (clickedCell.parent && !clickedCell.userData.index && clickedCell.userData.index !== 0) {
          clickedCell = clickedCell.parent;
        }

        if (clickedCell.userData.description) {
          setSelectedCell({
            ...clickedCell.userData.description,
            position: clickedCell.position.clone(),
            screenPos: {
              x: event.clientX,
              y: event.clientY
            }
          });
        }
      } else {
        setSelectedCell(null);
      }
    };

    const onMouseDown = (event) => {
      if (event.target.tagName === 'BUTTON') return;
      isMouseDownRef.current = true; // 마우스 버튼 눌림
      isDraggingRef.current = false; // 드래그 시작 시 false
      lastMouseRef.current = { x: event.clientX, y: event.clientY };
      if (containerRef.current) {
        containerRef.current.style.cursor = 'grabbing';
      }
    };
    
    const onMouseMove = (event) => {
      // 마우스 버튼이 눌려있지 않으면 아무것도 하지 않음
      if (!isMouseDownRef.current) return;

      const deltaX = event.clientX - lastMouseRef.current.x;
      const deltaY = event.clientY - lastMouseRef.current.y;

      // 마우스가 움직였으면 드래그 상태로 설정
      if (Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3) {
        isDraggingRef.current = true;
      }

      if (!isDraggingRef.current) return;

      // 화면 이동량을 월드 좌표로 변환 (줌 레벨 고려)
      const moveSpeed = cameraTargetRef.current.z * 0.001;
      cameraTargetRef.current.x -= deltaX * moveSpeed;
      cameraTargetRef.current.y += deltaY * moveSpeed;

      // 격자 범위로 제한
      cameraTargetRef.current.x = Math.max(GRID_BOUNDS.minX, Math.min(GRID_BOUNDS.maxX, cameraTargetRef.current.x));
      cameraTargetRef.current.y = Math.max(GRID_BOUNDS.minY, Math.min(GRID_BOUNDS.maxY, cameraTargetRef.current.y));

      lastMouseRef.current = { x: event.clientX, y: event.clientY };
    };
    
    const onMouseUp = () => {
      isMouseDownRef.current = false; // 마우스 버튼 뗌
      isDraggingRef.current = false;
      if (containerRef.current) {
        containerRef.current.style.cursor = 'grab';
      }
    };
    
    const onWheel = (event) => {
      event.preventDefault();
      
      // 1. 현재 마우스가 가리키는 월드 좌표 계산
      const rect = containerRef.current.getBoundingClientRect();
      const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      
      // 현재 카메라에서 마우스 방향의 월드 좌표
      const vec = new THREE.Vector3(ndcX, ndcY, 0);
      vec.unproject(camera);
      const dir = vec.sub(camera.position).normalize();
      const distance = -camera.position.z / dir.z;
      const worldPosOld = new THREE.Vector3().copy(camera.position).add(dir.multiplyScalar(distance));
      
      // 2. 줌 변경 (부호 반전)
      const zoomFactor = 1 - event.deltaY * 0.001;
      const oldZ = cameraTargetRef.current.z;
      cameraTargetRef.current.z *= zoomFactor;
      
      // 줌 범위 제한
      const baseDistance = calculateCameraDistance();
      const minZ = baseDistance / 10; // 최대 10배 줌
      const maxZ = baseDistance / 0.3; // 최소 0.3배 줌
      cameraTargetRef.current.z = Math.max(minZ, Math.min(maxZ, cameraTargetRef.current.z));
      
      // 3. 실제 줌 변화량 계산
      const actualZoomChange = cameraTargetRef.current.z / oldZ;
      
      // 4. 마우스가 가리키던 월드 좌표가 여전히 마우스 아래에 있도록 카메라 이동
      const offsetX = worldPosOld.x - cameraTargetRef.current.x;
      const offsetY = worldPosOld.y - cameraTargetRef.current.y;
      
      cameraTargetRef.current.x += offsetX * (1 - actualZoomChange);
      cameraTargetRef.current.y += offsetY * (1 - actualZoomChange);
      
      // 격자 범위로 제한
      cameraTargetRef.current.x = Math.max(GRID_BOUNDS.minX, Math.min(GRID_BOUNDS.maxX, cameraTargetRef.current.x));
      cameraTargetRef.current.y = Math.max(GRID_BOUNDS.minY, Math.min(GRID_BOUNDS.maxY, cameraTargetRef.current.y));
    };

    // 이벤트 리스너 등록
    window.addEventListener('click', onMouseClick);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: false });
    
    if (containerRef.current) {
      containerRef.current.style.cursor = 'grab';
    }

    // 화면 좌표 계산 함수 - 버튼은 격자 중심 아래에 배치
    const updateScreenPositions = () => {
      const positions = cells.map(cell => {
        // 버튼 위치는 원래 격자 중심(gridY) 기준
        const vector = new THREE.Vector3(
          cell.userData.gridX,
          cell.userData.gridY - 2.5, // 격자 중심에서 아래로 2.5 단위
          0
        );
        vector.project(camera);
        
        const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-(vector.y * 0.5) + 0.5) * window.innerHeight;
        
        return { x, y, index: cell.userData.index };
      });
      setCellScreenPositions(positions);
    };

    // 초기 화면 위치 계산
    setTimeout(() => {
      updateScreenPositions();
    }, 100);

    let frameCount = 0;
    const animate = () => {
      frameCount++;
      requestAnimationFrame(animate);

      // 세포 애니메이션
      cells.forEach((cell) => {
        const floatAmount = Math.sin(frameCount * 0.01 + cell.userData.floatOffset) * 0.2;
        cell.position.z = floatAmount;
        
        cell.rotation.z += cell.userData.rotSpeed;
        cell.rotation.y += cell.userData.rotSpeed * 0.5;
      });

      // 카메라를 타겟 위치로 부드럽게 이동
      camera.position.x += (cameraTargetRef.current.x - camera.position.x) * 0.1;
      camera.position.y += (cameraTargetRef.current.y - camera.position.y) * 0.1;
      camera.position.z += (cameraTargetRef.current.z - camera.position.z) * 0.1;
      
      // 카메라는 항상 자신의 x, y 위치를 바라봄 (정면 뷰)
      camera.lookAt(camera.position.x, camera.position.y, 0);

      if (frameCount % 2 === 0) {
        updateScreenPositions();
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      
      const newDistance = calculateCameraDistance();
      const zoomLevel = camera.position.z / cameraTargetRef.current.z;
      cameraTargetRef.current.z = newDistance;
      camera.position.z = newDistance;
      
      renderer.setSize(window.innerWidth, window.innerHeight);
      
      // 화면 크기 변경 시 세포 크기도 업데이트
      const newScale = calculateCellScale();
      cells.forEach((cell) => {
        cell.scale.set(newScale, newScale, newScale);
      });
      
      updateScreenPositions();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('click', onMouseClick);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', handleResize);
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // OBJ 파일만 Export
  const exportOBJOnly = (cell, filename) => {
    let objOutput = `# ${filename}\n`;
    objOutput += `mtllib ${filename}.mtl\n\n`;
    
    let vertexOffset = 1;
    let materialIndex = 0;
    
    cell.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const geometry = child.geometry;
        const materialName = `material_${materialIndex++}`;
        
        const vertices = geometry.attributes.position;
        const normals = geometry.attributes.normal;
        const indices = geometry.index;
        
        for (let i = 0; i < vertices.count; i++) {
          const v = new THREE.Vector3(
            vertices.getX(i),
            vertices.getY(i),
            vertices.getZ(i)
          );
          v.applyMatrix4(child.matrixWorld);
          objOutput += `v ${v.x} ${v.y} ${v.z}\n`;
        }
        
        if (normals) {
          for (let i = 0; i < normals.count; i++) {
            const n = new THREE.Vector3(
              normals.getX(i),
              normals.getY(i),
              normals.getZ(i)
            );
            const normalMatrix = new THREE.Matrix3().getNormalMatrix(child.matrixWorld);
            n.applyMatrix3(normalMatrix).normalize();
            objOutput += `vn ${n.x} ${n.y} ${n.z}\n`;
          }
        }
        
        objOutput += `\n`;
        objOutput += `usemtl ${materialName}\n`;
        
        if (indices) {
          for (let i = 0; i < indices.count; i += 3) {
            const a = indices.getX(i) + vertexOffset;
            const b = indices.getX(i + 1) + vertexOffset;
            const c = indices.getX(i + 2) + vertexOffset;
            objOutput += `f ${a}//${a} ${b}//${b} ${c}//${c}\n`;
          }
        }
        
        objOutput += `\n`;
        vertexOffset += vertices.count;
      }
    });
    
    const objBlob = new Blob([objOutput], { type: 'text/plain' });
    const objUrl = URL.createObjectURL(objBlob);
    const objLink = document.createElement('a');
    objLink.href = objUrl;
    objLink.download = `${filename}.obj`;
    objLink.style.display = 'none';
    document.body.appendChild(objLink);
    objLink.click();
    
    setTimeout(() => {
      document.body.removeChild(objLink);
      URL.revokeObjectURL(objUrl);
    }, 100);
  };

  // MTL 파일만 Export
  const exportMTLOnly = (cell, filename) => {
    let mtlOutput = `# Material Library for ${filename}\n\n`;
    
    let materialIndex = 0;
    
    cell.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const material = child.material;
        const materialName = `material_${materialIndex++}`;
        
        const color = material.color || new THREE.Color(1, 1, 1);
        const emissive = material.emissive || new THREE.Color(0, 0, 0);
        const shininess = material.shininess || 30;
        
        mtlOutput += `newmtl ${materialName}\n`;
        mtlOutput += `Ka ${emissive.r} ${emissive.g} ${emissive.b}\n`;
        mtlOutput += `Kd ${color.r} ${color.g} ${color.b}\n`;
        mtlOutput += `Ks 0.5 0.5 0.5\n`;
        mtlOutput += `Ns ${shininess}\n`;
        mtlOutput += `d 1.0\n`;
        mtlOutput += `illum 2\n\n`;
      }
    });
    
    const mtlBlob = new Blob([mtlOutput], { type: 'text/plain' });
    const mtlUrl = URL.createObjectURL(mtlBlob);
    const mtlLink = document.createElement('a');
    mtlLink.href = mtlUrl;
    mtlLink.download = `${filename}.mtl`;
    mtlLink.style.display = 'none';
    document.body.appendChild(mtlLink);
    mtlLink.click();
    
    setTimeout(() => {
      document.body.removeChild(mtlLink);
      URL.revokeObjectURL(mtlUrl);
    }, 100);
  };

  const downloadOBJ = (index) => {
    if (!cellsRef.current[index]) return;
    
    setExportStatus(`${cellsRef.current[index].name} OBJ 다운로드 중...`);
    
    try {
      const cell = cellsRef.current[index].object;
      const filename = cellsRef.current[index].name.replace(/\s+/g, '_');
      
      exportOBJOnly(cell, filename);
      
      setExportStatus(`${cellsRef.current[index].name} OBJ 완료!`);
      setTimeout(() => setExportStatus(''), 2000);
      
    } catch (error) {
      console.error('Export error:', error);
      setExportStatus(`오류: ${error.message}`);
      setTimeout(() => setExportStatus(''), 3000);
    }
  };

  const downloadMTL = (index) => {
    if (!cellsRef.current[index]) return;
    
    setExportStatus(`${cellsRef.current[index].name} MTL 다운로드 중...`);
    
    try {
      const cell = cellsRef.current[index].object;
      const filename = cellsRef.current[index].name.replace(/\s+/g, '_');
      
      exportMTLOnly(cell, filename);
      
      setExportStatus(`${cellsRef.current[index].name} MTL 완료!`);
      setTimeout(() => setExportStatus(''), 2000);
      
    } catch (error) {
      console.error('Export error:', error);
      setExportStatus(`오류: ${error.message}`);
      setTimeout(() => setExportStatus(''), 3000);
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />
      
      {/* 제목 */}
      <div className="absolute top-3 left-3 md:top-6 md:left-6 font-sans pointer-events-none">
        <h1 className="text-2xl md:text-4xl font-bold mb-1 md:mb-2 text-white drop-shadow-lg">
          세포 컬렉션 64종 🧬✨
        </h1>
        <p className="text-xs md:text-sm text-gray-300 drop-shadow hidden md:block">
          8x8 격자 배열 - 각각 다른 독특한 형태
        </p>
      </div>

      {/* 각 세포마다 버튼 배치 - 격자 셀의 아래쪽 영역 */}
      {cellScreenPositions.map((pos) => (
        <div
          key={pos.index}
          className="absolute pointer-events-auto"
          style={{
            left: `${pos.x}px`,
            top: `${pos.y}px`,
            transform: 'translate(-50%, -50%)',
            width: '50px',
          }}
        >
          {/* 버튼 영역 - 2열 그리드로 50:50 분할 */}
          <div className="w-full grid grid-cols-2 gap-0.5">
            <button
              onClick={() => downloadOBJ(pos.index)}
              className="bg-blue-500/95 hover:bg-blue-600 text-white text-[7px] font-semibold py-0 px-0.5 rounded shadow-sm hover:shadow-md hover:scale-105 transition-all"
            >
              OBJ
            </button>
            <button
              onClick={() => downloadMTL(pos.index)}
              className="bg-purple-500/95 hover:bg-purple-600 text-white text-[7px] font-semibold py-0 px-0.5 rounded shadow-sm hover:shadow-md hover:scale-105 transition-all"
            >
              MTL
            </button>
          </div>
        </div>
      ))}

      {/* Export 상태 */}
      {exportStatus && (
        <div className="absolute top-14 md:top-20 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-3 py-1.5 md:px-4 md:py-2 rounded-lg shadow-lg text-xs md:text-sm font-semibold animate-pulse">
          {exportStatus}
        </div>
      )}

      {/* 세포 정보 팝업 */}
      {selectedCell && (
        <div
          className="absolute pointer-events-none"
          style={{
            left: `${selectedCell.screenPos.x}px`,
            top: `${selectedCell.screenPos.y - 120}px`,
            transform: 'translate(-50%, 0)',
            maxWidth: '300px'
          }}
        >
          <div className="bg-white/95 backdrop-blur-sm rounded-xl shadow-2xl p-4 border-2 border-blue-400 pointer-events-auto">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-sm md:text-base font-bold text-blue-600">
                {selectedCell.name}
              </h3>
              <button
                onClick={() => setSelectedCell(null)}
                className="text-gray-400 hover:text-gray-600 text-lg leading-none pointer-events-auto"
              >
                ×
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex gap-2 text-xs">
                <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-medium">
                  {selectedCell.type}
                </span>
                <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-medium">
                  크기: {selectedCell.size}
                </span>
              </div>
              <p className="text-xs md:text-sm text-gray-700 leading-relaxed">
                {selectedCell.desc}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 사용 안내 */}
      <div className="absolute bottom-3 left-3 md:bottom-6 md:left-6 bg-white/90 backdrop-blur-sm rounded-xl shadow-xl p-3 md:p-4 max-w-xs md:max-w-md pointer-events-none">
        <p className="text-xs md:text-sm text-gray-700 font-medium">
          🧬 <strong>교육용 세포 시뮬레이터</strong>
        </p>
        <p className="text-[10px] md:text-xs text-gray-500 mt-1 md:mt-2">
          🔬 64종의 실제 세포들 (혈액, 신경, 면역 등)
        </p>
        <p className="text-[10px] md:text-xs text-gray-500 mt-0.5 md:mt-1">
          👆 세포 클릭하면 상세 정보 표시
        </p>
        <p className="text-[10px] md:text-xs text-gray-500 mt-0.5 md:mt-1">
          📥 각 세포 아래 버튼으로 OBJ/MTL 다운로드
        </p>
        <p className="text-[10px] md:text-xs text-gray-500 mt-0.5 md:mt-1">
          🔍 마우스 휠로 확대/축소 | 🖱️ 드래그로 이동
        </p>
      </div>
    </div>
  );
}

// React 앱 렌더링
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<CuteCells64Grid />);
