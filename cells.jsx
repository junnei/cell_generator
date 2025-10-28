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


// Cell 14-20 단순 버전

const createCell14 = () => { // 형질세포 - 하늘색 실린더 🔷
  const cell = new THREE.Group();

  // 길쭉한 실린더
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 1.8, 24),
    new THREE.MeshPhongMaterial({
      color: 0x55ccff,
      shininess: 100,
      emissive: 0x33aadd,
      emissiveIntensity: 0.6
    })
  );
  cell.add(body);

  return cell;
};

const createCell15 = () => { // 골수모세포 - 골드 육각별 ⭐
  const cell = new THREE.Group();

  // 중심 공
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffdd44,
      shininess: 100,
      emissive: 0xffcc22,
      emissiveIntensity: 0.7
    })
  );
  cell.add(center);

  // 6개 팔 (육각별)
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.3, 0.3),
      new THREE.MeshPhongMaterial({
        color: 0xffee66,
        shininess: 100,
        emissive: 0xffdd44,
        emissiveIntensity: 0.6
      })
    );

    arm.position.set(Math.cos(angle) * 0.9, 0, Math.sin(angle) * 0.9);
    arm.rotation.y = angle;

    cell.add(arm);
  }

  return cell;
};

const createCell16 = () => { // 기억T세포 - 에메랄드 링 💚
  const cell = new THREE.Group();

  // 토러스 (링 모양)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.4, 16, 32),
    new THREE.MeshPhongMaterial({
      color: 0x22dd88,
      shininess: 100,
      emissive: 0x11cc66,
      emissiveIntensity: 0.7
    })
  );
  cell.add(ring);

  return cell;
};

const createCell17 = () => { // 뉴런 - 퍼플 팔각별 ⭐
  const cell = new THREE.Group();

  // 중심 공
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xaa44ff,
      shininess: 100,
      emissive: 0x8822dd,
      emissiveIntensity: 0.6
    })
  );
  cell.add(body);

  // 8개의 돌기 (정팔면체 + 4개 추가)
  const directions = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1],
    [0.707, 0.707, 0], [-0.707, -0.707, 0]
  ];

  directions.forEach(dir => {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.1, 1.0, 12),
      new THREE.MeshPhongMaterial({
        color: 0xbb66ff,
        shininess: 100,
        emissive: 0x9944dd,
        emissiveIntensity: 0.5
      })
    );

    const length = Math.sqrt(dir[0]*dir[0] + dir[1]*dir[1] + dir[2]*dir[2]);
    const normalized = [dir[0]/length, dir[1]/length, dir[2]/length];

    const branchLength = 1.0;
    const sphereRadius = 0.8;
    const branchCenter = sphereRadius + branchLength / 2;

    branch.position.set(
      normalized[0] * branchCenter,
      normalized[1] * branchCenter,
      normalized[2] * branchCenter
    );

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(normalized[0], normalized[1], normalized[2]);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    branch.setRotationFromQuaternion(quaternion);

    cell.add(branch);
  });

  return cell;
};

const createCell18 = () => { // 성상세포 - 복숭아 별 🍑
  const cell = new THREE.Group();

  // 중심 공
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffaa77,
      shininess: 100,
      emissive: 0xff8855,
      emissiveIntensity: 0.6
    })
  );
  cell.add(center);

  // 5개의 팔 (별 모양)
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 1.2, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffbb88,
        shininess: 100,
        emissive: 0xff9966,
        emissiveIntensity: 0.5
      })
    );

    const x = Math.cos(angle);
    const z = Math.sin(angle);

    arm.position.set(x * 1.0, 0, z * 1.0);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, 0, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    arm.setRotationFromQuaternion(quaternion);

    cell.add(arm);
  }

  return cell;
};

const createCell19 = () => { // 미세아교세포 - 갈색 거북이 🐢
  const cell = new THREE.Group();

  // 반구형 몸체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xbb7744,
      shininess: 100,
      emissive: 0x995533,
      emissiveIntensity: 0.5
    })
  );
  body.scale.set(1.3, 0.7, 1.1); // 납작하게
  cell.add(body);

  return cell;
};

const createCell20 = () => { // 희소돌기아교세포 - 청록 꽃 💐
  const cell = new THREE.Group();

  // 중심
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0x44ddbb,
      shininess: 100,
      emissive: 0x22ccaa,
      emissiveIntensity: 0.6
    })
  );
  cell.add(center);

  // 4개 꽃잎 (평면)
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const petal = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 20, 20),
      new THREE.MeshPhongMaterial({
        color: 0x66eedd,
        shininess: 100,
        emissive: 0x44ccbb,
        emissiveIntensity: 0.5
      })
    );
    petal.scale.set(1.2, 0.5, 0.8); // 꽃잎 모양
    petal.position.set(
      Math.cos(angle) * 0.9,
      0,
      Math.sin(angle) * 0.9
    );
    cell.add(petal);
  }

  return cell;
};


// Cell 21-64 과장되고 연결된 버전

const createCell21 = () => { // 슈반세포 - 화이트 수초 겹겹이 🌀 (과장 버전)
  const cell = new THREE.Group();

  // 세포체 (더 길쭉하게)
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffeedd,
      shininess: 100,
      emissive: 0xffccbb,
      emissiveIntensity: 0.8
    })
  );
  soma.scale.set(2.0, 1.0, 1.0);
  cell.add(soma);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x7755aa,
      shininess: 100,
      emissive: 0x553388,
      emissiveIntensity: 0.9
    })
  );
  nucleus.position.set(0, 0.4, 0);
  cell.add(nucleus);

  // 수초 겹겹이 (12개로 증가) - 더 과장되게
  for (let i = 0; i < 12; i++) {
    const myelinLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7 + i * 0.12, 0.7 + i * 0.12, 0.6, 20),
      new THREE.MeshPhongMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.8,
        shininess: 120
      })
    );
    myelinLayer.position.set(0, -0.7, 0);
    myelinLayer.rotation.x = Math.PI / 2;
    cell.add(myelinLayer);
  }

  // 랑비에 결절 4개 (골드 포인트, 더 많이)
  for (let i = 0; i < 4; i++) {
    const node = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16),
      new THREE.MeshPhongMaterial({
        color: 0xffdd88,
        emissive: 0xffcc66,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    node.position.set(0, -0.7 + (i - 1.5) * 0.8, 0);
    node.rotation.x = Math.PI / 2;
    cell.add(node);
  }

  // 연결 미세섬유 (6개)
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const fiber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffeebb,
        emissive: 0xffddaa,
        emissiveIntensity: 0.7,
        shininess: 100
      })
    );
    fiber.position.set(
      Math.cos(angle) * 0.8,
      -0.7,
      Math.sin(angle) * 0.8
    );
    fiber.rotation.z = Math.PI / 2;
    fiber.rotation.y = angle;
    cell.add(fiber);
  }

  return cell;
};

const createCell22 = () => { // 뇌실상피세포 - 청록 섬모 움직이는 세포 🌊 (과장 버전)
  const cell = new THREE.Group();

  // 기둥 몸체 (더 크게)
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 2.0, 24),
    new THREE.MeshPhongMaterial({
      color: 0x44ddcc,
      shininess: 100,
      emissive: 0x33ccbb,
      emissiveIntensity: 0.8
    })
  );
  cell.add(body);

  // 핵 (크게)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x5544aa,
      shininess: 100,
      emissive: 0x443388,
      emissiveIntensity: 0.9
    })
  );
  nucleus.position.y = 0.2;
  cell.add(nucleus);

  // 많은 섬모 (25개 → 50개)
  const ciliaPositions = [];
  for (let i = 0; i < 50; i++) {
    const theta = (i / 50) * Math.PI * 2 * 2; // 2바퀴
    const wave = Math.sin(i * 0.3) * 0.3; // 물결치는 느낌

    const cilium = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.04, 1.2, 10),
      new THREE.MeshPhongMaterial({
        color: 0x66eeff,
        shininess: 100,
        emissive: 0x55ddee,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.cos(theta) * 0.7;
    const z = Math.sin(theta) * 0.7;

    cilium.position.set(x, 1.5 + wave, z);
    cilium.rotation.z = Math.cos(theta) * 0.3 + wave;
    cilium.rotation.x = Math.sin(theta) * 0.3;

    cell.add(cilium);

    // 섬모 끝 구체 저장
    ciliaPositions.push({
      x: x,
      y: 2.1 + wave,
      z: z
    });

    // 섬모 끝에 빛나는 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0x88ffff,
        emissive: 0x77eeff,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x, 2.1 + wave, z);
    cell.add(tip);
  }

  return cell;
};

const createCell23 = () => { // 감각뉴런 - 퍼플 돌기 많은 뉴런 🧠 (과장 버전)
  const cell = new THREE.Group();

  // 세포체 (더 크게)
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xaa66ff,
      shininess: 100,
      emissive: 0x8844dd,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x6633aa,
      shininess: 100,
      emissive: 0x552288,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 수상돌기 (25개 → 60개)
  const dendriteEnds = [];
  for (let i = 0; i < 60; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const dendrite = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.06, 1.4, 10),
      new THREE.MeshPhongMaterial({
        color: 0xcc88ff,
        shininess: 100,
        emissive: 0xaa66dd,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    dendrite.position.set(x * 1.4, y * 1.4, z * 1.4);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    dendrite.setRotationFromQuaternion(quaternion);

    cell.add(dendrite);

    // 돌기 끝 저장
    dendriteEnds.push({
      x: x * 2.1,
      y: y * 2.1,
      z: z * 2.1
    });

    // 돌기 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xdd99ff,
        emissive: 0xcc88ee,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 2.1, y * 2.1, z * 2.1);
    cell.add(tip);
  }

  // 돌기 끝들을 연결하는 네트워크 (20개 연결)
  for (let i = 0; i < 20; i++) {
    const idx1 = Math.floor(Math.random() * dendriteEnds.length);
    const idx2 = Math.floor(Math.random() * dendriteEnds.length);
    if (idx1 === idx2) continue;

    const p1 = dendriteEnds[idx1];
    const p2 = dendriteEnds[idx2];

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dz = p2.z - p1.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < 1.5) { // 가까운 것들만 연결
      const connector = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, distance, 8),
        new THREE.MeshPhongMaterial({
          color: 0xbb77ee,
          emissive: 0xaa66dd,
          emissiveIntensity: 0.7,
          transparent: true,
          opacity: 0.6,
          shininess: 100
        })
      );

      connector.position.set(
        (p1.x + p2.x) / 2,
        (p1.y + p2.y) / 2,
        (p1.z + p2.z) / 2
      );

      const up = new THREE.Vector3(0, 1, 0);
      const target = new THREE.Vector3(dx, dy, dz).normalize();
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(up, target);
      connector.setRotationFromQuaternion(quaternion);

      cell.add(connector);
    }
  }

  // 긴 축삭 (axon) - 12개 세그먼트 (더 길게)
  for (let i = 0; i < 12; i++) {
    const segment = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.8, 10),
      new THREE.MeshPhongMaterial({
        color: 0xbb88ee,
        shininess: 100,
        emissive: 0x9966cc,
        emissiveIntensity: 0.8
      })
    );
    segment.position.y = -2.0 - i * 0.7;
    cell.add(segment);

    // 세그먼트 연결 마디
    if (i < 11) {
      const joint = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 10),
        new THREE.MeshPhongMaterial({
          color: 0xcc99ff,
          emissive: 0xbb88ee,
          emissiveIntensity: 0.9,
          shininess: 120
        })
      );
      joint.position.y = -2.0 - (i + 0.5) * 0.7;
      cell.add(joint);
    }
  }

  return cell;
};

const createCell24 = () => { // 운동뉴런 - 레드 강한 뉴런 ⚡ (과장 버전)
  const cell = new THREE.Group();

  // 큰 세포체
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xff4466,
      shininess: 100,
      emissive: 0xee3355,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xaa2244,
      shininess: 100,
      emissive: 0x991133,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 수상돌기 (35개 → 70개)
  for (let i = 0; i < 70; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.6; // 위쪽 집중

    const dendrite = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.06, 1.2, 10),
      new THREE.MeshPhongMaterial({
        color: 0xff6688,
        shininess: 100,
        emissive: 0xff5577,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.cos(phi);
    const z = Math.sin(phi) * Math.sin(theta);

    dendrite.position.set(x * 1.5, y * 1.5, z * 1.5);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    dendrite.setRotationFromQuaternion(quaternion);

    cell.add(dendrite);

    // 돌기 끝 빛나는 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xff88aa,
        emissive: 0xff7799,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 2.1, y * 2.1, z * 2.1);
    cell.add(tip);
  }

  // 두꺼운 축삭 (15개 세그먼트)
  for (let i = 0; i < 15; i++) {
    const segment = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.9, 12),
      new THREE.MeshPhongMaterial({
        color: 0xff5577,
        shininess: 100,
        emissive: 0xee4466,
        emissiveIntensity: 0.8
      })
    );
    segment.position.y = -2.2 - i * 0.8;
    cell.add(segment);
  }

  return cell;
};

const createCell25 = () => { // 개재뉴런 - 옐로우 연결 뉴런 🔗 (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffdd44,
      shininess: 100,
      emissive: 0xffcc22,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xccaa22,
      shininess: 100,
      emissive: 0xbb9911,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 복잡한 돌기 네트워크 (50개)
  const branchEnds = [];
  for (let i = 0; i < 50; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.05, 1.0, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffee66,
        shininess: 100,
        emissive: 0xffdd44,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    branch.position.set(x * 1.2, y * 1.2, z * 1.2);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    branch.setRotationFromQuaternion(quaternion);

    cell.add(branch);

    branchEnds.push({
      x: x * 1.7,
      y: y * 1.7,
      z: z * 1.7
    });

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffff88,
        emissive: 0xffee77,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 1.7, y * 1.7, z * 1.7);
    cell.add(tip);
  }

  // 많은 연결선 (30개)
  for (let i = 0; i < 30; i++) {
    const idx1 = Math.floor(Math.random() * branchEnds.length);
    const idx2 = Math.floor(Math.random() * branchEnds.length);
    if (idx1 === idx2) continue;

    const p1 = branchEnds[idx1];
    const p2 = branchEnds[idx2];

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dz = p2.z - p1.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < 2.0) {
      const connector = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, distance, 8),
        new THREE.MeshPhongMaterial({
          color: 0xffee55,
          emissive: 0xffdd44,
          emissiveIntensity: 0.7,
          transparent: true,
          opacity: 0.7,
          shininess: 100
        })
      );

      connector.position.set(
        (p1.x + p2.x) / 2,
        (p1.y + p2.y) / 2,
        (p1.z + p2.z) / 2
      );

      const up = new THREE.Vector3(0, 1, 0);
      const target = new THREE.Vector3(dx, dy, dz).normalize();
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(up, target);
      connector.setRotationFromQuaternion(quaternion);

      cell.add(connector);
    }
  }

  return cell;
};

const createCell26 = () => { // 추상세포 - 민트 Y자 분지 🌿 (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0x44ffcc,
      shininess: 100,
      emissive: 0x33eebb,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x33aa88,
      shininess: 100,
      emissive: 0x228877,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 복잡한 Y자 분지 (8개 주요 가지)
  for (let i = 0; i < 8; i++) {
    const baseAngle = (i / 8) * Math.PI * 2;

    // 주 가지
    const mainBranch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.1, 1.5, 10),
      new THREE.MeshPhongMaterial({
        color: 0x66ffdd,
        shininess: 100,
        emissive: 0x55eedd,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.cos(baseAngle);
    const z = Math.sin(baseAngle);

    mainBranch.position.set(x * 1.3, 0.5, z * 1.3);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, 0.7, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    mainBranch.setRotationFromQuaternion(quaternion);

    cell.add(mainBranch);

    // 각 주 가지에서 3개씩 Y자 분지
    for (let j = 0; j < 3; j++) {
      const subAngle = baseAngle + (j - 1) * 0.4;

      const subBranch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.05, 1.0, 8),
        new THREE.MeshPhongMaterial({
          color: 0x88ffee,
          shininess: 100,
          emissive: 0x77eedd,
          emissiveIntensity: 0.8
        })
      );

      const sx = Math.cos(subAngle) * 1.2;
      const sz = Math.sin(subAngle) * 1.2;

      subBranch.position.set(x * 1.3 + sx, 1.2, z * 1.3 + sz);

      const subTarget = new THREE.Vector3(sx, 0.5, sz);
      const subQuaternion = new THREE.Quaternion();
      subQuaternion.setFromUnitVectors(up, subTarget);
      subBranch.setRotationFromQuaternion(subQuaternion);

      cell.add(subBranch);

      // 끝 구체
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 8, 8),
        new THREE.MeshPhongMaterial({
          color: 0xaaffff,
          emissive: 0x99ffee,
          emissiveIntensity: 0.9,
          shininess: 120
        })
      );
      tip.position.set(x * 1.3 + sx * 1.5, 1.7, z * 1.3 + sz * 1.5);
      cell.add(tip);
    }
  }

  return cell;
};

const createCell27 = () => { // 과립세포 - 핑크 과립 많은 세포 🎀 (과장 버전)
  const cell = new THREE.Group();

  // 작은 세포체
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xff88cc,
      shininess: 100,
      emissive: 0xff66aa,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xcc5588,
      shininess: 100,
      emissive: 0xbb4477,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 과립 (15개 → 40개)
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const granule = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0xffaadd,
        shininess: 100,
        emissive: 0xff99cc,
        emissiveIntensity: 0.8
      })
    );

    const radius = 1.0 + Math.random() * 0.4;
    const x = Math.sin(phi) * Math.cos(theta) * radius;
    const y = Math.sin(phi) * Math.sin(theta) * radius;
    const z = Math.cos(phi) * radius;

    granule.position.set(x, y, z);
    cell.add(granule);
  }

  // 짧은 돌기 (30개)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.04, 0.5, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffbbee,
        shininess: 100,
        emissive: 0xffaadd,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    process.position.set(x * 1.1, y * 1.1, z * 1.1);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    process.setRotationFromQuaternion(quaternion);

    cell.add(process);

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffccff,
        emissive: 0xffbbee,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 1.4, y * 1.4, z * 1.4);
    cell.add(tip);
  }

  return cell;
};

const createCell28 = () => { // 별아교세포 - 골드 별 모양 ⭐ (과장 버전)
  const cell = new THREE.Group();

  // 중심 세포체 (크게)
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffdd66,
      shininess: 100,
      emissive: 0xffcc44,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xccaa33,
      shininess: 100,
      emissive: 0xbb9922,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 방사형 돌기 (20개 → 50개)
  const processEnds = [];
  for (let i = 0; i < 50; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.06, 1.8, 10),
      new THREE.MeshPhongMaterial({
        color: 0xffee88,
        shininess: 100,
        emissive: 0xffdd66,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    process.position.set(x * 1.6, y * 1.6, z * 1.6);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    process.setRotationFromQuaternion(quaternion);

    cell.add(process);

    processEnds.push({
      x: x * 2.5,
      y: y * 2.5,
      z: z * 2.5
    });

    // 끝 발 (endfeet)
    const endfoot = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0xffffaa,
        emissive: 0xffee99,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    endfoot.position.set(x * 2.5, y * 2.5, z * 2.5);
    cell.add(endfoot);
  }

  // 돌기 끝들을 연결하는 네트워크 (25개)
  for (let i = 0; i < 25; i++) {
    const idx1 = Math.floor(Math.random() * processEnds.length);
    const idx2 = Math.floor(Math.random() * processEnds.length);
    if (idx1 === idx2) continue;

    const p1 = processEnds[idx1];
    const p2 = processEnds[idx2];

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dz = p2.z - p1.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < 2.5) {
      const connector = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, distance, 8),
        new THREE.MeshPhongMaterial({
          color: 0xffee77,
          emissive: 0xffdd66,
          emissiveIntensity: 0.7,
          transparent: true,
          opacity: 0.6,
          shininess: 100
        })
      );

      connector.position.set(
        (p1.x + p2.x) / 2,
        (p1.y + p2.y) / 2,
        (p1.z + p2.z) / 2
      );

      const up = new THREE.Vector3(0, 1, 0);
      const target = new THREE.Vector3(dx, dy, dz).normalize();
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(up, target);
      connector.setRotationFromQuaternion(quaternion);

      cell.add(connector);
    }
  }

  return cell;
};

const createCell29 = () => { // 신경모세포 - 라벤더 발달중인 뉴런 🌱 (과장 버전)
  const cell = new THREE.Group();

  // 미성숙 세포체
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xccaaff,
      shininess: 100,
      emissive: 0xaa88dd,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 핵 (크게)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x8866bb,
      shininess: 100,
      emissive: 0x7755aa,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 발달중인 돌기 (40개, 다양한 길이)
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const length = 0.4 + Math.random() * 0.8; // 다양한 길이

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.05, length, 8),
      new THREE.MeshPhongMaterial({
        color: 0xddbbff,
        shininess: 100,
        emissive: 0xccaaee,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    process.position.set(x * 1.1, y * 1.1, z * 1.1);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    process.setRotationFromQuaternion(quaternion);

    cell.add(process);

    // 성장 원뿔 (growth cone)
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.2, 8),
      new THREE.MeshPhongMaterial({
        color: 0xeeccff,
        emissive: 0xddbbee,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    const coneDistance = 1.1 + length / 2;
    cone.position.set(x * coneDistance, y * coneDistance, z * coneDistance);

    const coneQuaternion = new THREE.Quaternion();
    coneQuaternion.setFromUnitVectors(up, target);
    cone.setRotationFromQuaternion(coneQuaternion);

    cell.add(cone);
  }

  return cell;
};

const createCell30 = () => { // 방추세포 - 코랄 방추 모양 🧶 (과장 버전)
  const cell = new THREE.Group();

  // 방추 모양 몸체 (더 길게)
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xff8866,
      shininess: 100,
      emissive: 0xff6644,
      emissiveIntensity: 0.9
    })
  );
  body.scale.set(0.8, 2.5, 0.8);
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xcc5533,
      shininess: 100,
      emissive: 0xbb4422,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 양극에서 나오는 돌기 (각 끝에서 15개씩, 총 30개)
  for (let pole = 0; pole < 2; pole++) {
    const yPos = pole === 0 ? 2.5 : -2.5;
    const yDir = pole === 0 ? 1 : -1;

    for (let i = 0; i < 15; i++) {
      const theta = (i / 15) * Math.PI * 2;

      const process = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.05, 1.2, 8),
        new THREE.MeshPhongMaterial({
          color: 0xffaa88,
          shininess: 100,
          emissive: 0xff9977,
          emissiveIntensity: 0.8
        })
      );

      const x = Math.cos(theta) * 0.3;
      const z = Math.sin(theta) * 0.3;

      process.position.set(x, yPos, z);
      process.rotation.z = Math.cos(theta) * 0.5;
      process.rotation.x = Math.sin(theta) * 0.5;

      cell.add(process);

      // 끝 구체
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 8, 8),
        new THREE.MeshPhongMaterial({
          color: 0xffccaa,
          emissive: 0xffbb99,
          emissiveIntensity: 0.9,
          shininess: 120
        })
      );
      tip.position.set(x * 1.5, yPos + yDir * 0.6, z * 1.5);
      cell.add(tip);
    }
  }

  // 몸체 주변 미세섬유 (20개)
  for (let i = 0; i < 20; i++) {
    const theta = (i / 20) * Math.PI * 2;
    const yPos = -1.5 + Math.random() * 3;

    const fiber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8),
      new THREE.MeshPhongMaterial({
        color: 0xff9977,
        emissive: 0xff8866,
        emissiveIntensity: 0.7,
        shininess: 100
      })
    );

    fiber.position.set(
      Math.cos(theta) * 0.7,
      yPos,
      Math.sin(theta) * 0.7
    );
    fiber.rotation.z = Math.PI / 2;
    fiber.rotation.y = theta;

    cell.add(fiber);
  }

  return cell;
};

const createCell31 = () => { // 섬모상피세포 - 스카이블루 섬모 많은 세포 🌊 (과장 버전)
  const cell = new THREE.Group();

  // 기둥 모양 몸체 (더 크게)
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 2.0, 24),
    new THREE.MeshPhongMaterial({
      color: 0x66ccff,
      shininess: 100,
      emissive: 0x44aadd,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x4488aa,
      shininess: 100,
      emissive: 0x336699,
      emissiveIntensity: 0.9
    })
  );
  nucleus.position.y = 0.3;
  cell.add(nucleus);

  // 많은 섬모 (30개 → 70개)
  const ciliaEnds = [];
  for (let i = 0; i < 70; i++) {
    const theta = (i / 70) * Math.PI * 2 * 3; // 3바퀴

    const cilium = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.04, 1.5, 10),
      new THREE.MeshPhongMaterial({
        color: 0x88ddff,
        shininess: 100,
        emissive: 0x66bbdd,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.cos(theta) * 0.7;
    const z = Math.sin(theta) * 0.7;
    const wave = Math.sin(i * 0.2) * 0.3;

    cilium.position.set(x, 1.5 + wave, z);
    cilium.rotation.z = Math.cos(theta) * 0.3 + wave;
    cilium.rotation.x = Math.sin(theta) * 0.3;

    cell.add(cilium);

    ciliaEnds.push({
      x: x,
      y: 2.2 + wave,
      z: z
    });

    // 섬모 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xaaeeff,
        emissive: 0x99ddee,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x, 2.2 + wave, z);
    cell.add(tip);
  }

  return cell;
};

const createCell32 = () => { // 배상세포 - 민트 컵 모양 ☕ (과장 버전)
  const cell = new THREE.Group();

  // 컵 모양 몸체 (더 크게)
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0x66ffaa,
      shininess: 100,
      emissive: 0x44dd88,
      emissiveIntensity: 0.9
    })
  );
  body.scale.set(1.0, 1.5, 1.0);
  cell.add(body);

  // 핵 (아래쪽)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x44aa77,
      shininess: 100,
      emissive: 0x339966,
      emissiveIntensity: 0.9
    })
  );
  nucleus.position.y = -0.8;
  cell.add(nucleus);

  // 많은 점액 과립 (30개)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.5; // 위쪽 집중
    const radius = 0.7 + Math.random() * 0.5;

    const granule = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0x88ffcc,
        shininess: 100,
        emissive: 0x77eebb,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta) * radius;
    const y = Math.cos(phi) * radius + 0.5;
    const z = Math.sin(phi) * Math.sin(theta) * radius;

    granule.position.set(x, y, z);
    cell.add(granule);
  }

  // 분비 개구 (상단, 크게)
  const opening = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.6, 0.4, 16),
    new THREE.MeshPhongMaterial({
      color: 0xaaffdd,
      emissive: 0x99eedd,
      emissiveIntensity: 0.9,
      shininess: 120
    })
  );
  opening.position.y = 1.5;
  cell.add(opening);

  // 분비되는 점액 (12개 방울)
  for (let i = 0; i < 12; i++) {
    const theta = (i / 12) * Math.PI * 2;

    const mucusDrop = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xccffee,
        emissive: 0xbbffdd,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.8,
        shininess: 120
      })
    );

    mucusDrop.position.set(
      Math.cos(theta) * 0.4,
      1.8 + Math.random() * 0.5,
      Math.sin(theta) * 0.4
    );
    cell.add(mucusDrop);
  }

  return cell;
};

const createCell33 = () => { // 솔세포 - 라임 솔 모양 🧹 (과장 버전)
  const cell = new THREE.Group();

  // 실린더 몸체
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.7, 2.2, 24),
    new THREE.MeshPhongMaterial({
      color: 0xaaff66,
      shininess: 100,
      emissive: 0x88dd44,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x77aa33,
      shininess: 100,
      emissive: 0x668822,
      emissiveIntensity: 0.9
    })
  );
  nucleus.position.y = 0.3;
  cell.add(nucleus);

  // 미세융모 (솔 같은, 80개)
  for (let i = 0; i < 80; i++) {
    const theta = (i / 80) * Math.PI * 2 * 4; // 4바퀴

    const microvillus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 0.9, 8),
      new THREE.MeshPhongMaterial({
        color: 0xccff88,
        shininess: 100,
        emissive: 0xbbee77,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.cos(theta) * 0.55;
    const z = Math.sin(theta) * 0.55;

    microvillus.position.set(x, 1.6, z);

    cell.add(microvillus);

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xeeffaa,
        emissive: 0xddee99,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x, 2.05, z);
    cell.add(tip);
  }

  return cell;
};

const createCell34 = () => { // 편평상피세포 - 베이지 타일 🔲 (과장 버전)
  const cell = new THREE.Group();

  // 납작한 몸체 (더 크고 납작하게)
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.6, 2.5),
    new THREE.MeshPhongMaterial({
      color: 0xffddaa,
      shininess: 100,
      emissive: 0xffcc88,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵 (납작하게)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xccaa77,
      shininess: 100,
      emissive: 0xbb9966,
      emissiveIntensity: 0.9
    })
  );
  nucleus.scale.set(1.2, 0.5, 1.2);
  cell.add(nucleus);

  // 세포막 돌출 (40개)
  for (let i = 0; i < 40; i++) {
    const theta = (i / 40) * Math.PI * 2;
    const isTop = i % 2 === 0;

    const protrusion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.05, 0.4, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffeecc,
        emissive: 0xffddbb,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    const x = Math.cos(theta) * 1.2;
    const z = Math.sin(theta) * 1.2;

    protrusion.position.set(x, isTop ? 0.5 : -0.5, z);

    cell.add(protrusion);
  }

  return cell;
};

const createCell35 = () => { // 입방상피세포 - 피치 큐브 📦 (과장 버전)
  const cell = new THREE.Group();

  // 정육면체 몸체 (더 크게)
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 2.0, 2.0),
    new THREE.MeshPhongMaterial({
      color: 0xffaa88,
      shininess: 100,
      emissive: 0xff8866,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵 (중앙)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xcc7755,
      shininess: 100,
      emissive: 0xbb6644,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 상단 미세융모 (50개)
  for (let i = 0; i < 50; i++) {
    const x = -0.8 + Math.random() * 1.6;
    const z = -0.8 + Math.random() * 1.6;

    const microvillus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.03, 0.6, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffccaa,
        emissive: 0xffbbaa,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    microvillus.position.set(x, 1.3, z);
    cell.add(microvillus);

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffddcc,
        emissive: 0xffccbb,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x, 1.6, z);
    cell.add(tip);
  }

  // 측면 접합부 (각 면에 10개씩)
  for (let face = 0; face < 4; face++) {
    const angle = (face / 4) * Math.PI * 2;

    for (let j = 0; j < 10; j++) {
      const junction = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.15, 0.15),
        new THREE.MeshPhongMaterial({
          color: 0xff9977,
          emissive: 0xff8866,
          emissiveIntensity: 0.8,
          shininess: 100
        })
      );

      junction.position.set(
        Math.cos(angle) * 1.05,
        -0.8 + j * 0.18,
        Math.sin(angle) * 1.05
      );

      cell.add(junction);
    }
  }

  return cell;
};

const createCell36 = () => { // 원주상피세포 - 코랄 기둥 🏛 (과장 버전)
  const cell = new THREE.Group();

  // 긴 실린더 몸체
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 2.8, 24),
    new THREE.MeshPhongMaterial({
      color: 0xff9966,
      shininess: 100,
      emissive: 0xff7744,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵 (아래쪽)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xcc6633,
      shininess: 100,
      emissive: 0xbb5522,
      emissiveIntensity: 0.9
    })
  );
  nucleus.position.y = -0.7;
  cell.add(nucleus);

  // 상단 미세융모 (60개)
  for (let i = 0; i < 60; i++) {
    const theta = (i / 60) * Math.PI * 2 * 2;

    const microvillus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.03, 0.8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffbb88,
        emissive: 0xffaa77,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    const x = Math.cos(theta) * 0.6;
    const z = Math.sin(theta) * 0.6;

    microvillus.position.set(x, 1.8, z);
    cell.add(microvillus);

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffddaa,
        emissive: 0xffcc99,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x, 2.2, z);
    cell.add(tip);
  }

  // 분비 과립 (25개)
  for (let i = 0; i < 25; i++) {
    const theta = Math.random() * Math.PI * 2;
    const y = -1.0 + Math.random() * 2.0;
    const radius = 0.3 + Math.random() * 0.3;

    const granule = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xffccaa,
        emissive: 0xffbb99,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    granule.position.set(
      Math.cos(theta) * radius,
      y,
      Math.sin(theta) * radius
    );

    cell.add(granule);
  }

  return cell;
};

const createCell37 = () => { // 조골세포 - 아이보리 빌더 🏗 (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffffcc,
      shininess: 100,
      emissive: 0xffeeaa,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xccbb88,
      shininess: 100,
      emissive: 0xbbaa77,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 돌기 (40개)
  const processEnds = [];
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.05, 1.3, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffffdd,
        shininess: 100,
        emissive: 0xffeecc,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    process.position.set(x * 1.3, y * 1.3, z * 1.3);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    process.setRotationFromQuaternion(quaternion);

    cell.add(process);

    processEnds.push({
      x: x * 2.0,
      y: y * 2.0,
      z: z * 2.0
    });

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffffee,
        emissive: 0xffffdd,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 2.0, y * 2.0, z * 2.0);
    cell.add(tip);
  }

  // 골기질 침착 입자 (30개)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 1.5 + Math.random() * 0.5;

    const particle = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      new THREE.MeshPhongMaterial({
        color: 0xeeddbb,
        emissive: 0xddccaa,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    particle.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(particle);
  }

  return cell;
};

const createCell38 = () => { // 파골세포 - 크림슨 다핵 괴물 👾 (과장 버전)
  const cell = new THREE.Group();

  // 큰 세포체
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xdd5566,
      shininess: 100,
      emissive: 0xcc4455,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 많은 핵 (5개 → 8개)
  const nucleusPositions = [
    [0.3, 0.3, 0],
    [-0.3, -0.3, 0],
    [0, 0.3, 0.3],
    [0, -0.3, -0.3],
    [0.3, 0, 0.3],
    [-0.3, 0, -0.3],
    [0.4, -0.2, 0],
    [-0.2, 0.4, 0]
  ];

  nucleusPositions.forEach(pos => {
    const nucleus = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 18, 18),
      new THREE.MeshPhongMaterial({
        color: 0x882244,
        shininess: 100,
        emissive: 0x771133,
        emissiveIntensity: 0.9
      })
    );
    nucleus.position.set(pos[0], pos[1], pos[2]);
    cell.add(nucleus);
  });

  // 많은 흡수 돌기 (15개 → 30개)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.PI * 0.5 + (Math.random() - 0.5) * 0.8; // 아래쪽 집중

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.08, 1.5, 10),
      new THREE.MeshPhongMaterial({
        color: 0xee7788,
        shininess: 100,
        emissive: 0xdd6677,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.cos(phi);
    const z = Math.sin(phi) * Math.sin(theta);

    process.position.set(x * 1.7, y * 1.7, z * 1.7);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    process.setRotationFromQuaternion(quaternion);

    cell.add(process);

    // 끝 흡수 컵 (ruffled border)
    const cup = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 0.3, 12),
      new THREE.MeshPhongMaterial({
        color: 0xff99aa,
        emissive: 0xff8899,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    cup.position.set(x * 2.4, y * 2.4, z * 2.4);

    const cupQuaternion = new THREE.Quaternion();
    cupQuaternion.setFromUnitVectors(up, target);
    cup.setRotationFromQuaternion(cupQuaternion);

    cell.add(cup);
  }

  return cell;
};

const createCell39 = () => { // 연골세포 - 아쿠아 캡슐 💊 (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0x66ddff,
      shininess: 100,
      emissive: 0x44bbdd,
      emissiveIntensity: 0.9
    })
  );
  cell.add(soma);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x4499bb,
      shininess: 100,
      emissive: 0x338899,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 연골기질 캡슐 (여러 겹)
  for (let i = 0; i < 5; i++) {
    const capsule = new THREE.Mesh(
      new THREE.SphereGeometry(1.3 + i * 0.25, 24, 24),
      new THREE.MeshPhongMaterial({
        color: 0x88eeff,
        emissive: 0x77ddee,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.3 - i * 0.04,
        shininess: 120
      })
    );
    cell.add(capsule);
  }

  // 미토콘드리아 (20개)
  for (let i = 0; i < 20; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.3 + Math.random() * 0.5;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0x99ffee,
        emissive: 0x88eedd,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(mito);
  }

  // 짧은 돌기 (25개)
  for (let i = 0; i < 25; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.05, 0.6, 8),
      new THREE.MeshPhongMaterial({
        color: 0xaaffff,
        emissive: 0x99eeee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    process.position.set(x * 1.1, y * 1.1, z * 1.1);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    process.setRotationFromQuaternion(quaternion);

    cell.add(process);
  }

  return cell;
};

const createCell40 = () => { // 섬유아세포 - 라벤더 실 뭉치 🧵 (과장 버전)
  const cell = new THREE.Group();

  // 세포체 (길쭉한)
  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xccbbff,
      shininess: 100,
      emissive: 0xaa99dd,
      emissiveIntensity: 0.9
    })
  );
  soma.scale.set(1.8, 0.9, 0.9);
  cell.add(soma);

  // 핵 (길쭉한)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x8877bb,
      shininess: 100,
      emissive: 0x7766aa,
      emissiveIntensity: 0.9
    })
  );
  nucleus.scale.set(1.5, 0.8, 0.8);
  cell.add(nucleus);

  // 많은 돌기 (40개)
  const processEnds = [];
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.05, 1.5, 8),
      new THREE.MeshPhongMaterial({
        color: 0xddccff,
        shininess: 100,
        emissive: 0xccbbee,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    process.position.set(x * 1.4, y * 1.4, z * 1.4);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    process.setRotationFromQuaternion(quaternion);

    cell.add(process);

    processEnds.push({
      x: x * 2.2,
      y: y * 2.2,
      z: z * 2.2
    });

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xeeddff,
        emissive: 0xddccee,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 2.2, y * 2.2, z * 2.2);
    cell.add(tip);
  }

  // 콜라겐 섬유 (30개 연결선)
  for (let i = 0; i < 30; i++) {
    const idx1 = Math.floor(Math.random() * processEnds.length);
    const idx2 = Math.floor(Math.random() * processEnds.length);
    if (idx1 === idx2) continue;

    const p1 = processEnds[idx1];
    const p2 = processEnds[idx2];

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dz = p2.z - p1.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < 3.0) {
      const fiber = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, distance, 8),
        new THREE.MeshPhongMaterial({
          color: 0xccbbee,
          emissive: 0xbbaadd,
          emissiveIntensity: 0.7,
          transparent: true,
          opacity: 0.6,
          shininess: 100
        })
      );

      fiber.position.set(
        (p1.x + p2.x) / 2,
        (p1.y + p2.y) / 2,
        (p1.z + p2.z) / 2
      );

      const up = new THREE.Vector3(0, 1, 0);
      const target = new THREE.Vector3(dx, dy, dz).normalize();
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(up, target);
      fiber.setRotationFromQuaternion(quaternion);

      cell.add(fiber);
    }
  }

  return cell;
};

const createCell41 = () => { // 지방세포 - 골드 비누방울 🫧 (과장 버전)
  const cell = new THREE.Group();

  // 큰 지방 방울 (더 크게)
  const lipidDroplet = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffee88,
      shininess: 120,
      emissive: 0xffdd66,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.9
    })
  );
  cell.add(lipidDroplet);

  // 주변 세포막 (얇은 겉막)
  const membrane = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffffaa,
      emissive: 0xffee99,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.4,
      shininess: 120
    })
  );
  cell.add(membrane);

  // 핵 (밀려서 한쪽 끝)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 18, 18),
    new THREE.MeshPhongMaterial({
      color: 0xccaa66,
      shininess: 100,
      emissive: 0xbb9955,
      emissiveIntensity: 0.9
    })
  );
  nucleus.position.set(1.3, 0.8, 0);
  cell.add(nucleus);

  // 미토콘드리아 (12개, 가장자리)
  for (let i = 0; i < 12; i++) {
    const theta = (i / 12) * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xffcc77,
        emissive: 0xffbb66,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * 1.4,
      Math.sin(phi) * Math.sin(theta) * 1.4,
      Math.cos(phi) * 1.4
    );

    cell.add(mito);
  }

  return cell;
};

const createCell42 = () => { // 평활근세포 - 마젠타 나선 🌀 (과장 버전)
  const cell = new THREE.Group();

  // 긴 실린더 몸체
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 3.5, 24),
    new THREE.MeshPhongMaterial({
      color: 0xff66aa,
      shininess: 100,
      emissive: 0xff4488,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 길쭉한 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xcc3366,
      shininess: 100,
      emissive: 0xbb2255,
      emissiveIntensity: 0.9
    })
  );
  nucleus.scale.set(0.8, 3.0, 0.8);
  cell.add(nucleus);

  // 나선형 수축 섬유 (40개)
  for (let i = 0; i < 40; i++) {
    const y = -1.5 + (i / 40) * 3.0;
    const theta = (i / 40) * Math.PI * 8; // 나선

    const fiber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.15, 8),
      new THREE.MeshPhongMaterial({
        color: 0xff88cc,
        emissive: 0xff77bb,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    fiber.position.set(
      Math.cos(theta) * 0.5,
      y,
      Math.sin(theta) * 0.5
    );

    fiber.rotation.z = Math.PI / 2;
    fiber.rotation.y = theta;

    cell.add(fiber);
  }

  // 미토콘드리아 (25개)
  for (let i = 0; i < 25; i++) {
    const y = -1.5 + Math.random() * 3.0;
    const theta = Math.random() * Math.PI * 2;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffaadd,
        emissive: 0xff99cc,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.cos(theta) * 0.3,
      y,
      Math.sin(theta) * 0.3
    );

    cell.add(mito);
  }

  return cell;
};

const createCell43 = () => { // 골격근세포 - 레드 줄무늬 💪 (과장 버전)
  const cell = new THREE.Group();

  // 매우 긴 실린더
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 4.5, 24),
    new THREE.MeshPhongMaterial({
      color: 0xff5555,
      shininess: 100,
      emissive: 0xff3333,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 많은 핵 (8개, 주변부)
  for (let i = 0; i < 8; i++) {
    const y = -1.8 + (i / 8) * 3.6;
    const theta = (i / 8) * Math.PI * 2;

    const nucleus = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 18, 18),
      new THREE.MeshPhongMaterial({
        color: 0xaa2222,
        shininess: 100,
        emissive: 0x991111,
        emissiveIntensity: 0.9
      })
    );

    nucleus.scale.set(1.2, 0.8, 0.8);

    nucleus.position.set(
      Math.cos(theta) * 0.55,
      y,
      Math.sin(theta) * 0.55
    );

    cell.add(nucleus);
  }

  // 가로무늬 (30개)
  for (let i = 0; i < 30; i++) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 0.1, 24),
      new THREE.MeshPhongMaterial({
        color: 0xff7777,
        emissive: 0xff5555,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );

    band.position.y = -2.2 + (i / 30) * 4.4;
    cell.add(band);
  }

  // 미오필라멘트 (50개)
  for (let i = 0; i < 50; i++) {
    const theta = (i / 50) * Math.PI * 2;

    const filament = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 4.0, 8),
      new THREE.MeshPhongMaterial({
        color: 0xff9999,
        emissive: 0xff8888,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    filament.position.set(
      Math.cos(theta) * 0.6,
      0,
      Math.sin(theta) * 0.6
    );

    cell.add(filament);
  }

  return cell;
};

const createCell44 = () => { // 간세포 - 브라운 육각 🍯 (과장 버전)
  const cell = new THREE.Group();

  // 육각형 몸체 (더 크게)
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 1.5, 6),
    new THREE.MeshPhongMaterial({
      color: 0xbb7744,
      shininess: 100,
      emissive: 0xaa6633,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵 2개 (이핵)
  const nucleus1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x884422,
      shininess: 100,
      emissive: 0x773311,
      emissiveIntensity: 0.9
    })
  );
  nucleus1.position.set(0.4, 0.2, 0);
  cell.add(nucleus1);

  const nucleus2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x884422,
      shininess: 100,
      emissive: 0x773311,
      emissiveIntensity: 0.9
    })
  );
  nucleus2.position.set(-0.4, -0.2, 0);
  cell.add(nucleus2);

  // 많은 미토콘드리아 (30개)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.4 + Math.random() * 0.6;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xdd9966,
        emissive: 0xcc8855,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(mito);
  }

  // 글리코겐 과립 (25개)
  for (let i = 0; i < 25; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.5 + Math.random() * 0.5;

    const granule = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xeeaa77,
        emissive: 0xdd9966,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    granule.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(granule);
  }

  // 미세융모 (담관 쪽, 30개)
  for (let i = 0; i < 30; i++) {
    const theta = (i / 30) * Math.PI * 2;

    const microvillus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.03, 0.5, 8),
      new THREE.MeshPhongMaterial({
        color: 0xcc9966,
        emissive: 0xbb8855,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    const x = Math.cos(theta) * 1.0;
    const z = Math.sin(theta) * 1.0;

    microvillus.position.set(x, 1.0, z);
    cell.add(microvillus);
  }

  return cell;
};

const createCell45 = () => { // 장세포 - 로즈 흡수 세포 🌹 (과장 버전)
  const cell = new THREE.Group();

  // 원주 몸체
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 2.5, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffaacc,
      shininess: 100,
      emissive: 0xff88aa,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xcc7799,
      shininess: 100,
      emissive: 0xbb6688,
      emissiveIntensity: 0.9
    })
  );
  nucleus.position.y = -0.5;
  cell.add(nucleus);

  // 많은 미세융모 (100개!)
  for (let i = 0; i < 100; i++) {
    const theta = (i / 100) * Math.PI * 2 * 5;

    const microvillus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 1.0, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffccdd,
        emissive: 0xffbbcc,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    const x = Math.cos(theta) * 0.6;
    const z = Math.sin(theta) * 0.6;

    microvillus.position.set(x, 1.7, z);
    cell.add(microvillus);

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffddee,
        emissive: 0xffccdd,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x, 2.2, z);
    cell.add(tip);
  }

  // 흡수 소포 (20개)
  for (let i = 0; i < 20; i++) {
    const theta = Math.random() * Math.PI * 2;
    const y = -0.8 + Math.random() * 1.5;
    const radius = 0.3 + Math.random() * 0.3;

    const vesicle = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xffeeff,
        emissive: 0xffddee,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.7,
        shininess: 120
      })
    );

    vesicle.position.set(
      Math.cos(theta) * radius,
      y,
      Math.sin(theta) * radius
    );

    cell.add(vesicle);
  }

  return cell;
};

const createCell46 = () => { // 위벽세포 - 옐로우 분비기 🍋 (과장 버전)
  const cell = new THREE.Group();

  // 큰 세포체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffee66,
      shininess: 100,
      emissive: 0xffdd44,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xccbb33,
      shininess: 100,
      emissive: 0xbbaa22,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 분비 세관 (40개)
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const canaliculus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.05, 1.0, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffff88,
        emissive: 0xffee77,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    canaliculus.position.set(x * 1.4, y * 1.4, z * 1.4);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    canaliculus.setRotationFromQuaternion(quaternion);

    cell.add(canaliculus);

    // 끝 분비 개구
    const opening = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffffaa,
        emissive: 0xffff99,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    opening.position.set(x * 1.9, y * 1.9, z * 1.9);
    cell.add(opening);
  }

  // 미토콘드리아 (30개)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.4 + Math.random() * 0.6;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xffdd77,
        emissive: 0xffcc66,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(mito);
  }

  return cell;
};

const createCell47 = () => { // 폐포세포 I형 - 스카이 얇은 막 ☁️ (과장 버전)
  const cell = new THREE.Group();

  // 매우 얇고 넓은 몸체
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.3, 3.0),
    new THREE.MeshPhongMaterial({
      color: 0xaaddff,
      shininess: 100,
      emissive: 0x88bbdd,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.85
    })
  );
  cell.add(body);

  // 작은 핵 (한쪽 끝)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 18, 18),
    new THREE.MeshPhongMaterial({
      color: 0x6699bb,
      shininess: 100,
      emissive: 0x558899,
      emissiveIntensity: 0.9
    })
  );
  nucleus.scale.set(1.2, 0.5, 1.2);
  nucleus.position.set(1.0, 0, 0.5);
  cell.add(nucleus);

  // 미토콘드리아 (15개, 가장자리)
  for (let i = 0; i < 15; i++) {
    const theta = (i / 15) * Math.PI * 2;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xcceeff,
        emissive: 0xbbddee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.3, 0.7, 1.0);

    mito.position.set(
      Math.cos(theta) * 1.2,
      0,
      Math.sin(theta) * 1.2
    );

    cell.add(mito);
  }

  // 세포막 돌출 (40개, 위아래)
  for (let i = 0; i < 40; i++) {
    const x = -1.3 + Math.random() * 2.6;
    const z = -1.3 + Math.random() * 2.6;
    const isTop = i % 2 === 0;

    const protrusion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.03, 0.2, 6),
      new THREE.MeshPhongMaterial({
        color: 0xddeeff,
        emissive: 0xccddee,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.8,
        shininess: 100
      })
    );

    protrusion.position.set(x, isTop ? 0.25 : -0.25, z);
    cell.add(protrusion);
  }

  return cell;
};

const createCell48 = () => { // 폐포세포 II형 - 민트 계면활성제 💚 (과장 버전)
  const cell = new THREE.Group();

  // 입방 모양 몸체
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.5, 1.5),
    new THREE.MeshPhongMaterial({
      color: 0x66ddaa,
      shininess: 100,
      emissive: 0x44bb88,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x449977,
      shininess: 100,
      emissive: 0x338866,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 층판소체 (30개)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.4 + Math.random() * 0.4;

    const lamellarbody = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0x88ffcc,
        emissive: 0x77eebb,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    lamellarbody.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(lamellarbody);

    // 층판 구조 (내부 링)
    for (let j = 0; j < 3; j++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.08 + j * 0.02, 0.015, 8, 12),
        new THREE.MeshPhongMaterial({
          color: 0xaaffdd,
          emissive: 0x99eedd,
          emissiveIntensity: 0.7,
          shininess: 100
        })
      );

      ring.position.copy(lamellarbody.position);
      ring.rotation.x = Math.random() * Math.PI;
      ring.rotation.y = Math.random() * Math.PI;

      cell.add(ring);
    }
  }

  // 미세융모 (상단, 40개)
  for (let i = 0; i < 40; i++) {
    const x = -0.6 + Math.random() * 1.2;
    const z = -0.6 + Math.random() * 1.2;

    const microvillus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 0.5, 8),
      new THREE.MeshPhongMaterial({
        color: 0xaaffdd,
        emissive: 0x99eecc,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    microvillus.position.set(x, 1.0, z);
    cell.add(microvillus);
  }

  return cell;
};

const createCell49 = () => { // 심근세포 - 크림슨 격자 ❤️ (과장 버전)
  const cell = new THREE.Group();

  // 긴 실린더 몸체
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 4.0, 24),
    new THREE.MeshPhongMaterial({
      color: 0xdd4444,
      shininess: 100,
      emissive: 0xcc3333,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 중앙 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x991111,
      shininess: 100,
      emissive: 0x880000,
      emissiveIntensity: 0.9
    })
  );
  nucleus.scale.set(1.0, 1.5, 1.0);
  cell.add(nucleus);

  // 가로무늬 (50개, 더 많이)
  for (let i = 0; i < 50; i++) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.06, 24),
      new THREE.MeshPhongMaterial({
        color: 0xff6666,
        emissive: 0xff4444,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );

    band.position.y = -1.95 + (i / 50) * 3.9;
    cell.add(band);
  }

  // 많은 미토콘드리아 (50개)
  for (let i = 0; i < 50; i++) {
    const y = -1.8 + Math.random() * 3.6;
    const theta = Math.random() * Math.PI * 2;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xff8888,
        emissive: 0xff7777,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.cos(theta) * 0.5,
      y,
      Math.sin(theta) * 0.5
    );

    cell.add(mito);
  }

  // 개재판 (intercalated discs, 8개)
  for (let i = 0; i < 8; i++) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 0.15, 24),
      new THREE.MeshPhongMaterial({
        color: 0xffaaaa,
        emissive: 0xff9999,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );

    disc.position.y = -1.8 + (i / 7) * 3.6;
    cell.add(disc);
  }

  return cell;
};

const createCell50 = () => { // 신장근위세뇨관세포 - 핑크 솔 🧹 (과장 버전)
  const cell = new THREE.Group();

  // 입방 몸체
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1.8, 1.8),
    new THREE.MeshPhongMaterial({
      color: 0xffaacc,
      shininess: 100,
      emissive: 0xff88aa,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xcc7799,
      shininess: 100,
      emissive: 0xbb6688,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 매우 많은 미세융모 (120개!)
  for (let i = 0; i < 120; i++) {
    const x = -0.7 + Math.random() * 1.4;
    const z = -0.7 + Math.random() * 1.4;

    const microvillus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 1.2, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffccee,
        emissive: 0xffbbdd,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    microvillus.position.set(x, 1.5, z);
    cell.add(microvillus);

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffddff,
        emissive: 0xffccee,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x, 2.1, z);
    cell.add(tip);
  }

  // 많은 미토콘드리아 (40개)
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.3 + Math.random() * 0.5;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xffbbdd,
        emissive: 0xffaacc,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(mito);
  }

  return cell;
};

const createCell51 = () => { // 신장원위세뇨관세포 - 라벤더 튜브 🧪 (과장 버전)
  const cell = new THREE.Group();

  // 입방 몸체
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.6, 1.6),
    new THREE.MeshPhongMaterial({
      color: 0xccbbff,
      shininess: 100,
      emissive: 0xaa99dd,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x8877bb,
      shininess: 100,
      emissive: 0x7766aa,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 짧은 미세융모 (50개)
  for (let i = 0; i < 50; i++) {
    const x = -0.6 + Math.random() * 1.2;
    const z = -0.6 + Math.random() * 1.2;

    const microvillus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 0.4, 8),
      new THREE.MeshPhongMaterial({
        color: 0xddccff,
        emissive: 0xccbbee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    microvillus.position.set(x, 1.0, z);
    cell.add(microvillus);
  }

  // 많은 미토콘드리아 (35개)
  for (let i = 0; i < 35; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.3 + Math.random() * 0.4;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xeeddff,
        emissive: 0xddccee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(mito);
  }

  // 측면 채널 단백질 (40개)
  for (let face = 0; face < 4; face++) {
    const angle = (face / 4) * Math.PI * 2;

    for (let j = 0; j < 10; j++) {
      const channel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8),
        new THREE.MeshPhongMaterial({
          color: 0xffddff,
          emissive: 0xeeccee,
          emissiveIntensity: 0.8,
          shininess: 100
        })
      );

      channel.position.set(
        Math.cos(angle) * 0.85,
        -0.6 + j * 0.14,
        Math.sin(angle) * 0.85
      );

      channel.rotation.z = Math.PI / 2;
      channel.rotation.y = angle;

      cell.add(channel);
    }
  }

  return cell;
};

const createCell52 = () => { // 내분비세포 - 골드 호르몬 공장 ⚗️ (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffdd88,
      shininess: 100,
      emissive: 0xffcc66,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xccaa55,
      shininess: 100,
      emissive: 0xbb9944,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 분비 과립 (50개)
  for (let i = 0; i < 50; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.5 + Math.random() * 0.5;

    const granule = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0xffffaa,
        emissive: 0xffee99,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    granule.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(granule);
  }

  // 골지체 (8개)
  for (let i = 0; i < 8; i++) {
    const theta = (i / 8) * Math.PI * 2;

    for (let j = 0; j < 5; j++) {
      const golgi = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.05, 0.2),
        new THREE.MeshPhongMaterial({
          color: 0xffeecc,
          emissive: 0xffddbb,
          emissiveIntensity: 0.8,
          shininess: 100
        })
      );

      golgi.position.set(
        Math.cos(theta) * 0.8,
        -0.1 + j * 0.08,
        Math.sin(theta) * 0.8
      );

      cell.add(golgi);
    }
  }

  // 분비 소포 (30개, 표면으로 이동 중)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.9 + Math.random() * 0.3;

    const vesicle = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xffffdd,
        emissive: 0xffffcc,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.8,
        shininess: 120
      })
    );

    vesicle.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(vesicle);
  }

  return cell;
};

const createCell53 = () => { // 외분비세포 - 터키블루 효소 공장 🏭 (과장 버전)
  const cell = new THREE.Group();

  // 피라미드 모양 몸체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0x55ccdd,
      shininess: 100,
      emissive: 0x33aabb,
      emissiveIntensity: 0.9
    })
  );
  body.scale.set(1.0, 1.3, 1.0);
  cell.add(body);

  // 핵 (기저부)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x338899,
      shininess: 100,
      emissive: 0x227788,
      emissiveIntensity: 0.9
    })
  );
  nucleus.position.y = -0.6;
  cell.add(nucleus);

  // 많은 zymogen 과립 (40개, 정점 쪽)
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.5;
    const radius = 0.3 + Math.random() * 0.5;

    const granule = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0x77eeff,
        emissive: 0x66ddee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    granule.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.cos(phi) * radius + 0.5,
      Math.sin(phi) * Math.sin(theta) * radius
    );

    cell.add(granule);
  }

  // 조면소포체 (30개)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const y = -0.8 + Math.random() * 1.0;
    const radius = 0.4 + Math.random() * 0.3;

    const rer = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.05, 0.15),
      new THREE.MeshPhongMaterial({
        color: 0x99ffff,
        emissive: 0x88eeff,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    rer.position.set(
      Math.cos(theta) * radius,
      y,
      Math.sin(theta) * radius
    );

    cell.add(rer);

    // 리보솜 (각 RER에 5개)
    for (let j = 0; j < 5; j++) {
      const ribosome = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 6, 6),
        new THREE.MeshPhongMaterial({
          color: 0xaaffff,
          emissive: 0x99ffee,
          emissiveIntensity: 0.8,
          shininess: 100
        })
      );

      ribosome.position.set(
        Math.cos(theta) * radius + (j - 2) * 0.06,
        y + 0.04,
        Math.sin(theta) * radius
      );

      cell.add(ribosome);
    }
  }

  return cell;
};

const createCell54 = () => { // 췌장베타세포 - 퍼플 인슐린 💉 (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xaa77dd,
      shininess: 100,
      emissive: 0x8855bb,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x6644aa,
      shininess: 100,
      emissive: 0x553399,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 인슐린 과립 (60개!)
  for (let i = 0; i < 60; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.4 + Math.random() * 0.6;

    const granule = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0xcc99ff,
        emissive: 0xbb88ee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    granule.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(granule);

    // 결정화된 인슐린 core
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.06),
      new THREE.MeshPhongMaterial({
        color: 0xddbbff,
        emissive: 0xccaaee,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );

    core.position.copy(granule.position);
    cell.add(core);
  }

  // 미토콘드리아 (25개)
  for (let i = 0; i < 25; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.3 + Math.random() * 0.4;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xddaaff,
        emissive: 0xcc99ee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(mito);
  }

  return cell;
};

const createCell55 = () => { // 갑상선세포 - 터키즈 여포 🦋 (과장 버전)
  const cell = new THREE.Group();

  // 입방 세포체
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.6, 1.6),
    new THREE.MeshPhongMaterial({
      color: 0x44dddd,
      shininess: 100,
      emissive: 0x33bbbb,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x339999,
      shininess: 100,
      emissive: 0x228888,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 미세융모 (정점, 40개)
  for (let i = 0; i < 40; i++) {
    const x = -0.6 + Math.random() * 1.2;
    const z = -0.6 + Math.random() * 1.2;

    const microvillus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 0.6, 8),
      new THREE.MeshPhongMaterial({
        color: 0x66ffff,
        emissive: 0x55eeee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    microvillus.position.set(x, 1.1, z);
    cell.add(microvillus);
  }

  // 콜로이드 소포 (30개)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.3 + Math.random() * 0.4;

    const vesicle = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0x88ffff,
        emissive: 0x77eeee,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.8,
        shininess: 120
      })
    );

    vesicle.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(vesicle);
  }

  // 기저 돌기 (20개)
  for (let i = 0; i < 20; i++) {
    const theta = (i / 20) * Math.PI * 2;

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.04, 0.5, 8),
      new THREE.MeshPhongMaterial({
        color: 0x77eeff,
        emissive: 0x66ddee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    const x = Math.cos(theta) * 0.7;
    const z = Math.sin(theta) * 0.7;

    process.position.set(x, -1.05, z);
    cell.add(process);
  }

  return cell;
};

const createCell56 = () => { // 멜라닌세포 - 브라운 색소 🎨 (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0x996644,
      shininess: 100,
      emissive: 0x885533,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x664422,
      shininess: 100,
      emissive: 0x553311,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 수상돌기 (50개, 매우 길고 가지침)
  const dendriteEnds = [];
  for (let i = 0; i < 50; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const dendrite = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.05, 1.8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xaa7755,
        shininess: 100,
        emissive: 0x996644,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    dendrite.position.set(x * 1.3, y * 1.3, z * 1.3);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    dendrite.setRotationFromQuaternion(quaternion);

    cell.add(dendrite);

    dendriteEnds.push({
      x: x * 2.2,
      y: y * 2.2,
      z: z * 2.2
    });

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xcc9977,
        emissive: 0xbb8866,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 2.2, y * 2.2, z * 2.2);
    cell.add(tip);
  }

  // 멜라노좀 (60개, 많이!)
  for (let i = 0; i < 60; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.3 + Math.random() * 0.8;

    const melanosome = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0x442211,
        emissive: 0x331100,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    melanosome.scale.set(1.5, 1.0, 1.0);

    melanosome.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(melanosome);
  }

  return cell;
};

const createCell57 = () => { // 케라틴세포 - 피치 각질 📄 (과장 버전)
  const cell = new THREE.Group();

  // 편평한 몸체
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.6, 2.2),
    new THREE.MeshPhongMaterial({
      color: 0xffccaa,
      shininess: 100,
      emissive: 0xffbb99,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵 (납작)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 18, 18),
    new THREE.MeshPhongMaterial({
      color: 0xcc9977,
      shininess: 100,
      emissive: 0xbb8866,
      emissiveIntensity: 0.9
    })
  );
  nucleus.scale.set(1.3, 0.5, 1.3);
  cell.add(nucleus);

  // 케라틴 섬유 (60개, 평행하게)
  for (let i = 0; i < 60; i++) {
    const x = -1.0 + (i % 10) * 0.22;
    const z = -1.0 + Math.floor(i / 10) * 0.35;

    const fiber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffddcc,
        emissive: 0xffccbb,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    fiber.position.set(x, 0, z);
    fiber.rotation.x = Math.PI / 2;

    cell.add(fiber);
  }

  // 데스모좀 (20개)
  for (let i = 0; i < 20; i++) {
    const theta = (i / 20) * Math.PI * 2;

    const desmosome = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.15, 0.15),
      new THREE.MeshPhongMaterial({
        color: 0xffeecc,
        emissive: 0xffddbb,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    desmosome.position.set(
      Math.cos(theta) * 1.15,
      0,
      Math.sin(theta) * 1.15
    );

    cell.add(desmosome);
  }

  return cell;
};

const createCell58 = () => { // 랑게르한스세포 - 라임 면역 감시 👀 (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xaaff66,
      shininess: 100,
      emissive: 0x88dd44,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵 (특이한 모양)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x77aa33,
      shininess: 100,
      emissive: 0x668822,
      emissiveIntensity: 0.9
    })
  );
  nucleus.scale.set(1.3, 0.8, 1.0);
  cell.add(nucleus);

  // 많은 수상돌기 (40개)
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const dendrite = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.05, 1.5, 8),
      new THREE.MeshPhongMaterial({
        color: 0xccff88,
        shininess: 100,
        emissive: 0xbbee77,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    dendrite.position.set(x * 1.3, y * 1.3, z * 1.3);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    dendrite.setRotationFromQuaternion(quaternion);

    cell.add(dendrite);

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xeeffaa,
        emissive: 0xddee99,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 2.1, y * 2.1, z * 2.1);
    cell.add(tip);
  }

  // Birbeck 과립 (25개, 테니스 라켓 모양)
  for (let i = 0; i < 25; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.3 + Math.random() * 0.5;

    const granule = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8),
      new THREE.MeshPhongMaterial({
        color: 0xddff99,
        emissive: 0xccee88,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    granule.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(granule);

    // 끝 고리
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.02, 8, 12),
      new THREE.MeshPhongMaterial({
        color: 0xeeffbb,
        emissive: 0xddee99,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    ring.position.copy(granule.position);
    ring.position.y += 0.15;

    cell.add(ring);
  }

  return cell;
};

const createCell59 = () => { // 정자세포 - 실버 미사일 🚀 (과장 버전)
  const cell = new THREE.Group();

  // 머리 (타원형)
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xccddee,
      shininess: 120,
      emissive: 0xbbccdd,
      emissiveIntensity: 0.9
    })
  );
  head.scale.set(0.8, 1.2, 0.7);
  head.position.y = 1.5;
  cell.add(head);

  // 첨체 (캡)
  const acrosome = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 16, 16),
    new THREE.MeshPhongMaterial({
      color: 0x99bbcc,
      shininess: 120,
      emissive: 0x88aacc,
      emissiveIntensity: 0.9
    })
  );
  acrosome.scale.set(0.8, 0.6, 0.7);
  acrosome.position.y = 2.0;
  cell.add(acrosome);

  // 중편 (미토콘드리아 나선, 더 많이)
  for (let i = 0; i < 20; i++) {
    const y = 0.3 + (i / 20) * 1.0;
    const theta = (i / 20) * Math.PI * 4;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xddeeff,
        emissive: 0xccddee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(0.8, 1.2, 0.8);

    mito.position.set(
      Math.cos(theta) * 0.25,
      y,
      Math.sin(theta) * 0.25
    );

    cell.add(mito);
  }

  // 긴 편모 (매우 길게, 15개 세그먼트)
  for (let i = 0; i < 15; i++) {
    const segment = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xeeffff,
        shininess: 100,
        emissive: 0xddeeff,
        emissiveIntensity: 0.8
      })
    );

    const y = 0.3 - i * 0.7;
    const wave = Math.sin(i * 0.5) * 0.3;

    segment.position.set(wave, y, 0);
    segment.rotation.z = wave * 0.5;

    cell.add(segment);
  }

  // 편모 끝 구체
  const flagellumTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    new THREE.MeshPhongMaterial({
      color: 0xffffff,
      emissive: 0xeeffff,
      emissiveIntensity: 0.9,
      shininess: 120
    })
  );
  flagellumTip.position.y = -9.8;
  cell.add(flagellumTip);

  return cell;
};

const createCell60 = () => { // 난자세포 - 골든 구체 🥚 (과장 버전)
  const cell = new THREE.Group();

  // 매우 큰 세포
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 32, 32),
    new THREE.MeshPhongMaterial({
      color: 0xffddaa,
      shininess: 100,
      emissive: 0xffcc88,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 큰 핵 (germinal vesicle)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xccaa77,
      shininess: 100,
      emissive: 0xbb9966,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.9
    })
  );
  cell.add(nucleus);

  // 핵소체 (nucleolus, 매우 크게)
  const nucleolus = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x997755,
      shininess: 100,
      emissive: 0x886644,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleolus);

  // 많은 피질 과립 (80개)
  for (let i = 0; i < 80; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const granule = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0xffeecc,
        emissive: 0xffddbb,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    granule.position.set(
      Math.sin(phi) * Math.cos(theta) * 1.9,
      Math.sin(phi) * Math.sin(theta) * 1.9,
      Math.cos(phi) * 1.9
    );

    cell.add(granule);
  }

  // 투명대 (zona pellucida, 여러 겹)
  for (let i = 0; i < 3; i++) {
    const zona = new THREE.Mesh(
      new THREE.SphereGeometry(2.3 + i * 0.15, 32, 32),
      new THREE.MeshPhongMaterial({
        color: 0xffffee,
        emissive: 0xffffdd,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.3 - i * 0.05,
        shininess: 120
      })
    );

    cell.add(zona);
  }

  // 난황 과립 (40개)
  for (let i = 0; i < 40; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.5 + Math.random() * 1.3;

    const yolk = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0xffcc66,
        emissive: 0xffbb55,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    yolk.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(yolk);
  }

  return cell;
};

const createCell61 = () => { // 줄기세포 - 레인보우 잠재력 🌈 (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0xffaaff,
      shininess: 100,
      emissive: 0xff88ee,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 큰 핵 (핵/세포질 비율 높음)
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0xcc77dd,
      shininess: 100,
      emissive: 0xbb66cc,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 여러 핵소체 (4개)
  const nucleolusPositions = [
    [0.3, 0.3, 0],
    [-0.3, -0.3, 0],
    [0, 0.3, 0.3],
    [0, -0.3, -0.3]
  ];

  nucleolusPositions.forEach(pos => {
    const nucleolus = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0x9944aa,
        shininess: 100,
        emissive: 0x883399,
        emissiveIntensity: 0.9
      })
    );
    nucleolus.position.set(pos[0], pos[1], pos[2]);
    cell.add(nucleolus);
  });

  // 미토콘드리아 (30개, 미성숙)
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.8 + Math.random() * 0.15;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xffccff,
        emissive: 0xffbbee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.3, 0.9, 0.9);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(mito);
  }

  // 표면 마커 (50개)
  for (let i = 0; i < 50; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 0.15, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffddff,
        emissive: 0xffccee,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    marker.position.set(x * 1.05, y * 1.05, z * 1.05);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    marker.setRotationFromQuaternion(quaternion);

    cell.add(marker);

    // 마커 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xffeeff,
        emissive: 0xffddee,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 1.13, y * 1.13, z * 1.13);
    cell.add(tip);
  }

  return cell;
};

const createCell62 = () => { // 암세포 - 다크퍼플 비정상 ☠️ (과장 버전)
  const cell = new THREE.Group();

  // 비정상적으로 큰 세포체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0x774488,
      shininess: 100,
      emissive: 0x663377,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 비정상적으로 큰 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x442255,
      shininess: 100,
      emissive: 0x331144,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 비정상 핵소체 (8개, 너무 많음)
  for (let i = 0; i < 8; i++) {
    const theta = (i / 8) * Math.PI * 2;
    const phi = Math.PI / 3;

    const nucleolus = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshPhongMaterial({
        color: 0x221133,
        shininess: 100,
        emissive: 0x110022,
        emissiveIntensity: 0.9
      })
    );

    nucleolus.position.set(
      Math.sin(phi) * Math.cos(theta) * 0.6,
      Math.sin(phi) * Math.sin(theta) * 0.6,
      Math.cos(phi) * 0.6
    );

    cell.add(nucleolus);
  }

  // 비정상 돌기 (60개, 무질서하게)
  for (let i = 0; i < 60; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const length = 0.5 + Math.random() * 1.0;

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.06, length, 8),
      new THREE.MeshPhongMaterial({
        color: 0x995599,
        shininess: 100,
        emissive: 0x884488,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    process.position.set(x * 1.5, y * 1.5, z * 1.5);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    process.setRotationFromQuaternion(quaternion);

    cell.add(process);

    // 비정상 끝 구조
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xaa66aa,
        emissive: 0x995599,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    const tipDistance = 1.5 + length / 2;
    tip.position.set(x * tipDistance, y * tipDistance, z * tipDistance);
    cell.add(tip);
  }

  // 과도한 미토콘드리아 (50개)
  for (let i = 0; i < 50; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.3 + Math.random() * 0.9;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xaa77aa,
        emissive: 0x996699,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(mito);
  }

  return cell;
};

const createCell63 = () => { // 발세포 (Podocyte) - 아쿠아 필터 🧽 (과장 버전)
  const cell = new THREE.Group();

  // 세포체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0x66ddee,
      shininess: 100,
      emissive: 0x44bbcc,
      emissiveIntensity: 0.9
    })
  );
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x4499aa,
      shininess: 100,
      emissive: 0x338899,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 주돌기 (12개, primary processes)
  for (let i = 0; i < 12; i++) {
    const theta = (i / 12) * Math.PI * 2;
    const phi = Math.PI * 0.5;

    const primaryProcess = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.1, 1.5, 10),
      new THREE.MeshPhongMaterial({
        color: 0x88eeff,
        shininess: 100,
        emissive: 0x77ddee,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.cos(phi);
    const z = Math.sin(phi) * Math.sin(theta);

    primaryProcess.position.set(x * 1.4, y * 1.4, z * 1.4);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    primaryProcess.setRotationFromQuaternion(quaternion);

    cell.add(primaryProcess);

    // 각 주돌기에서 족돌기 (pedicels) 8개씩
    for (let j = 0; j < 8; j++) {
      const pedicelAngle = theta + (j - 3.5) * 0.15;

      const pedicel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.04, 0.8, 8),
        new THREE.MeshPhongMaterial({
          color: 0xaaffff,
          shininess: 100,
          emissive: 0x99eeee,
          emissiveIntensity: 0.8
        })
      );

      const px = Math.cos(pedicelAngle);
      const pz = Math.sin(pedicelAngle);

      pedicel.position.set(
        x * 1.4 + px * 0.6,
        y * 1.4 - 0.8,
        z * 1.4 + pz * 0.6
      );

      const pTarget = new THREE.Vector3(px, -0.5, pz);
      const pQuaternion = new THREE.Quaternion();
      pQuaternion.setFromUnitVectors(up, pTarget);
      pedicel.setRotationFromQuaternion(pQuaternion);

      cell.add(pedicel);

      // 족돌기 끝 구체
      const pedicelTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshPhongMaterial({
          color: 0xccffff,
          emissive: 0xbbffee,
          emissiveIntensity: 0.9,
          shininess: 120
        })
      );

      pedicelTip.position.set(
        x * 1.4 + px * 0.9,
        y * 1.4 - 1.2,
        z * 1.4 + pz * 0.9
      );

      cell.add(pedicelTip);
    }
  }

  return cell;
};

const createCell64 = () => { // 메산지움세포 - 민트 지지 🌿 (과장 버전)
  const cell = new THREE.Group();

  // 불규칙 세포체
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 24),
    new THREE.MeshPhongMaterial({
      color: 0x66ffaa,
      shininess: 100,
      emissive: 0x44dd88,
      emissiveIntensity: 0.9
    })
  );
  body.scale.set(1.3, 0.9, 1.1);
  cell.add(body);

  // 핵
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 20, 20),
    new THREE.MeshPhongMaterial({
      color: 0x44aa77,
      shininess: 100,
      emissive: 0x339966,
      emissiveIntensity: 0.9
    })
  );
  cell.add(nucleus);

  // 많은 돌기 (50개, 지지 역할)
  const processEnds = [];
  for (let i = 0; i < 50; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;

    const process = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.05, 1.3, 8),
      new THREE.MeshPhongMaterial({
        color: 0x88ffcc,
        shininess: 100,
        emissive: 0x77eebb,
        emissiveIntensity: 0.8
      })
    );

    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);

    process.position.set(x * 1.3, y * 1.3, z * 1.3);

    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3(x, y, z);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, target);
    process.setRotationFromQuaternion(quaternion);

    cell.add(process);

    processEnds.push({
      x: x * 2.0,
      y: y * 2.0,
      z: z * 2.0
    });

    // 끝 구체
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshPhongMaterial({
        color: 0xaaffdd,
        emissive: 0x99eedd,
        emissiveIntensity: 0.9,
        shininess: 120
      })
    );
    tip.position.set(x * 2.0, y * 2.0, z * 2.0);
    cell.add(tip);
  }

  // 세포외기질 섬유 (30개 연결)
  for (let i = 0; i < 30; i++) {
    const idx1 = Math.floor(Math.random() * processEnds.length);
    const idx2 = Math.floor(Math.random() * processEnds.length);
    if (idx1 === idx2) continue;

    const p1 = processEnds[idx1];
    const p2 = processEnds[idx2];

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dz = p2.z - p1.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < 2.5) {
      const fiber = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, distance, 8),
        new THREE.MeshPhongMaterial({
          color: 0x99ffdd,
          emissive: 0x88eedd,
          emissiveIntensity: 0.7,
          transparent: true,
          opacity: 0.6,
          shininess: 100
        })
      );

      fiber.position.set(
        (p1.x + p2.x) / 2,
        (p1.y + p2.y) / 2,
        (p1.z + p2.z) / 2
      );

      const up = new THREE.Vector3(0, 1, 0);
      const target = new THREE.Vector3(dx, dy, dz).normalize();
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(up, target);
      fiber.setRotationFromQuaternion(quaternion);

      cell.add(fiber);
    }
  }

  // 미토콘드리아 (25개)
  for (let i = 0; i < 25; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const radius = 0.3 + Math.random() * 0.5;

    const mito = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshPhongMaterial({
        color: 0xccffee,
        emissive: 0xbbffdd,
        emissiveIntensity: 0.8,
        shininess: 100
      })
    );

    mito.scale.set(1.5, 1.0, 1.0);

    mito.position.set(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.sin(phi) * Math.sin(theta) * radius,
      Math.cos(phi) * radius
    );

    cell.add(mito);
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
