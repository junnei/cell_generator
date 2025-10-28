import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function CuteCells64Grid() {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const cellsRef = useRef([]);
  const [cellsList, setCellsList] = useState([]);
  const [exportStatus, setExportStatus] = useState('');
  const [cellScreenPositions, setCellScreenPositions] = useState([]);
  
  // 2D 뷰를 위한 상태
  const cameraTargetRef = useRef({ x: 0, y: 0, z: 80 }); // 카메라 타겟 위치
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

    // 64가지 완전히 다른 세포 디자인
    const createCell1 = () => { // 큰 가시 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xff69b4, shininess: 70, emissive: 0xff1493, emissiveIntensity: 0.2 })
      );
      cell.add(body);
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.2, 1.5, 8),
          new THREE.MeshPhongMaterial({ color: 0xff8fb4, shininess: 60 })
        );
        spike.position.set(Math.cos(angle) * 2, Math.sin(angle) * 2, 0);
        spike.rotation.z = angle - Math.PI / 2;
        cell.add(spike);
      }
      return cell;
    };

    const createCell2 = () => { // 이중 링 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xff8c42, shininess: 70, emissive: 0xff6b2b, emissiveIntensity: 0.2 })
      );
      cell.add(body);
      for (let i = 0; i < 2; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.8 + i * 0.5, 0.15, 12, 24),
          new THREE.MeshPhongMaterial({ color: 0xffb366, shininess: 80 })
        );
        ring.rotation.x = Math.PI / 2;
        cell.add(ring);
      }
      return cell;
    };

    const createCell3 = () => { // 별 모양 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x26c6da, shininess: 70, emissive: 0x00acc1, emissiveIntensity: 0.2 })
      );
      cell.add(body);
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const arm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.1, 2, 8),
          new THREE.MeshPhongMaterial({ color: 0x4dd0e1, shininess: 60 })
        );
        arm.position.set(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0);
        arm.rotation.z = angle - Math.PI / 2;
        cell.add(arm);
        const tip = new THREE.Mesh(
          new THREE.SphereGeometry(0.4, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0x80deea, shininess: 80 })
        );
        tip.position.set(Math.cos(angle) * 2.5, Math.sin(angle) * 2.5, 0);
        cell.add(tip);
      }
      return cell;
    };

    const createCell4 = () => { // 삼중 구체 세포
      const cell = new THREE.Group();
      const colors = [0xab47bc, 0x9c27b0, 0x7b1fa2];
      for (let i = 0; i < 3; i++) {
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(1.2 - i * 0.2, 32, 32),
          new THREE.MeshPhongMaterial({ color: colors[i], shininess: 70, emissive: colors[i], emissiveIntensity: 0.15 })
        );
        sphere.position.x = (i - 1) * 1.2;
        cell.add(sphere);
      }
      return cell;
    };

    const createCell5 = () => { // 크리스탈 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.5, 0),
        new THREE.MeshPhongMaterial({ color: 0x66bb6a, shininess: 90, emissive: 0x4caf50, emissiveIntensity: 0.3 })
      );
      cell.add(body);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const crystal = new THREE.Mesh(
          new THREE.ConeGeometry(0.2, 0.8, 4),
          new THREE.MeshPhongMaterial({ color: 0x81c784, shininess: 80 })
        );
        crystal.position.set(Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, 0);
        crystal.rotation.z = angle - Math.PI / 2;
        cell.add(crystal);
      }
      return cell;
    };

    const createCell6 = () => { // 꽃 모양 세포
      const cell = new THREE.Group();
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xffa726, shininess: 70, emissive: 0xff9800, emissiveIntensity: 0.2 })
      );
      cell.add(center);
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const petal = new THREE.Mesh(
          new THREE.SphereGeometry(0.6, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0xffb74d, shininess: 60 })
        );
        petal.scale.set(1, 1.5, 0.3);
        petal.position.set(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0);
        petal.rotation.z = angle;
        cell.add(petal);
      }
      return cell;
    };

    const createCell7 = () => { // 톱니바퀴 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.5, 0.6, 32),
        new THREE.MeshPhongMaterial({ color: 0x42a5f5, shininess: 70, emissive: 0x2196f3, emissiveIntensity: 0.2 })
      );
      body.rotation.x = Math.PI / 2;
      cell.add(body);
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const tooth = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 1, 0.6),
          new THREE.MeshPhongMaterial({ color: 0x64b5f6, shininess: 60 })
        );
        tooth.position.set(Math.cos(angle) * 1.8, Math.sin(angle) * 1.8, 0);
        tooth.rotation.z = angle;
        cell.add(tooth);
      }
      return cell;
    };

    const createCell8 = () => { // 촉수 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.3, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xef5350, shininess: 70, emissive: 0xe53935, emissiveIntensity: 0.2 })
      );
      cell.add(body);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        for (let j = 0; j < 4; j++) {
          const segment = new THREE.Mesh(
            new THREE.SphereGeometry(0.25 - j * 0.04, 12, 12),
            new THREE.MeshPhongMaterial({ color: 0xef5350, shininess: 60 })
          );
          const dist = 1.5 + j * 0.5;
          segment.position.set(Math.cos(angle) * dist, Math.sin(angle) * dist, j * 0.2);
          cell.add(segment);
        }
      }
      return cell;
    };

    const createCell9 = () => { // 육각형 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.5, 0.5, 6),
        new THREE.MeshPhongMaterial({ color: 0x26a69a, shininess: 70, emissive: 0x00897b, emissiveIntensity: 0.2 })
      );
      body.rotation.x = Math.PI / 2;
      cell.add(body);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const hex = new THREE.Mesh(
          new THREE.CylinderGeometry(0.4, 0.4, 0.3, 6),
          new THREE.MeshPhongMaterial({ color: 0x4db6ac, shininess: 80 })
        );
        hex.rotation.x = Math.PI / 2;
        hex.position.set(Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, 0);
        cell.add(hex);
      }
      return cell;
    };

    const createCell10 = () => { // 이중 나선 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * Math.PI * 4;
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 12, 12),
          new THREE.MeshPhongMaterial({ color: 0xec407a, shininess: 80 })
        );
        sphere.position.set(Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, (i - 10) * 0.15);
        cell.add(sphere);
      }
      return cell;
    };

    const createCell11 = () => { // 피라미드 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.TetrahedronGeometry(1.8, 0),
        new THREE.MeshPhongMaterial({ color: 0x5c6bc0, shininess: 70, emissive: 0x3f51b5, emissiveIntensity: 0.2 })
      );
      cell.add(body);
      for (let i = 0; i < 4; i++) {
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.3, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0x7986cb, shininess: 80 })
        );
        const angle = (i / 4) * Math.PI * 2;
        sphere.position.set(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0);
        cell.add(sphere);
      }
      return cell;
    };

    const createCell12 = () => { // 솜사탕 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 15; i++) {
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.3 + Math.random() * 0.3, 12, 12),
          new THREE.MeshPhongMaterial({ color: 0xffeb3b, shininess: 70, transparent: true, opacity: 0.8 })
        );
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 1.5;
        sphere.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, (Math.random() - 0.5) * 1);
        cell.add(sphere);
      }
      return cell;
    };

    const createCell13 = () => { // 상자 클러스터 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 12; i++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.4, 0.4),
          new THREE.MeshPhongMaterial({ color: 0x29b6f6, shininess: 70 })
        );
        const angle = (i / 12) * Math.PI * 2;
        box.position.set(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, (Math.random() - 0.5) * 0.8);
        box.rotation.set(Math.random(), Math.random(), Math.random());
        cell.add(box);
      }
      return cell;
    };

    const createCell14 = () => { // 왕관 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.5, 1.2, 32),
        new THREE.MeshPhongMaterial({ color: 0xba68c8, shininess: 70, emissive: 0xa855b5, emissiveIntensity: 0.2 })
      );
      cell.add(body);
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.2, 1.2, 6),
          new THREE.MeshPhongMaterial({ color: 0xce93d8, shininess: 80 })
        );
        // 왕관처럼 위쪽으로 spike 배치
        spike.position.set(Math.cos(angle) * 1.2, 1.2, Math.sin(angle) * 1.2);
        spike.rotation.x = Math.PI / 2; // 위를 향하도록 회전
        spike.rotation.z = angle;
        cell.add(spike);
      }
      return cell;
    };

    const createCell15 = () => { // 나선 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 30; i++) {
        const angle = (i / 30) * Math.PI * 6;
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 12, 12),
          new THREE.MeshPhongMaterial({ color: 0x8bc34a, shininess: 80 })
        );
        const radius = 0.5 + (i / 30) * 1.5;
        sphere.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
        cell.add(sphere);
      }
      return cell;
    };

    const createCell16 = () => { // 다이아몬드 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.6, 1),
        new THREE.MeshPhongMaterial({ color: 0xff7043, shininess: 95, emissive: 0xf4511e, emissiveIntensity: 0.3 })
      );
      cell.add(body);
      return cell;
    };

    const createCell17 = () => { // 버블 클러스터 세포
      const cell = new THREE.Group();
      const sizes = [1.2, 0.9, 0.7, 0.8, 0.6];
      const colors = [0x7e57c2, 0x9575cd, 0xb39ddb, 0xce93d8, 0xe1bee7];
      for (let i = 0; i < 5; i++) {
        const bubble = new THREE.Mesh(
          new THREE.SphereGeometry(sizes[i], 24, 24),
          new THREE.MeshPhongMaterial({ color: colors[i], shininess: 90, transparent: true, opacity: 0.85 })
        );
        const angle = (i / 5) * Math.PI * 2;
        bubble.position.set(Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, 0);
        cell.add(bubble);
      }
      return cell;
    };

    const createCell18 = () => { // 별가루 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x66bb6a, shininess: 70, emissive: 0x388e3c, emissiveIntensity: 0.2 })
      );
      cell.add(body);
      for (let i = 0; i < 20; i++) {
        const star = new THREE.Mesh(
          new THREE.TetrahedronGeometry(0.1, 0),
          new THREE.MeshPhongMaterial({ color: 0xa5d6a7, shininess: 100 })
        );
        const angle = Math.random() * Math.PI * 2;
        const height = Math.random() * Math.PI;
        const r = 1.5 + Math.random() * 0.5;
        star.position.set(
          Math.cos(angle) * Math.sin(height) * r,
          Math.sin(angle) * Math.sin(height) * r,
          Math.cos(height) * r
        );
        cell.add(star);
      }
      return cell;
    };

    const createCell19 = () => { // 삼각뿔 클러스터 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const pyramid = new THREE.Mesh(
          new THREE.ConeGeometry(0.4, 1, 4),
          new THREE.MeshPhongMaterial({ color: 0xffa726, shininess: 70 })
        );
        pyramid.position.set(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0);
        pyramid.rotation.z = angle - Math.PI / 2;
        cell.add(pyramid);
      }
      return cell;
    };

    const createCell20 = () => { // 눈송이 세포
      const cell = new THREE.Group();
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.8, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xff5252, shininess: 70 })
      );
      cell.add(center);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        for (let j = 0; j < 3; j++) {
          const arm = new THREE.Mesh(
            new THREE.BoxGeometry(0.15, 0.8, 0.15),
            new THREE.MeshPhongMaterial({ color: 0xff8a80, shininess: 60 })
          );
          arm.position.set(Math.cos(angle) * (0.8 + j * 0.5), Math.sin(angle) * (0.8 + j * 0.5), 0);
          arm.rotation.z = angle;
          cell.add(arm);
        }
      }
      return cell;
    };

    const createCell21 = () => { // 구슬 체인 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const bead = new THREE.Mesh(
          new THREE.SphereGeometry(0.35, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0x4dd0e1, shininess: 90 })
        );
        bead.position.set(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0);
        cell.add(bead);
      }
      return cell;
    };

    const createCell22 = () => { // 복합 링 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1 + i * 0.4, 0.1, 12, 24),
          new THREE.MeshPhongMaterial({ color: 0xf06292, shininess: 80 })
        );
        ring.rotation.x = (i / 3) * Math.PI;
        cell.add(ring);
      }
      return cell;
    };

    const createCell23 = () => { // 입방체 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2, 2, 2),
        new THREE.MeshPhongMaterial({ color: 0xaed581, shininess: 70, emissive: 0x9ccc65, emissiveIntensity: 0.2 })
      );
      cell.add(body);
      for (let i = 0; i < 8; i++) {
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.25, 12, 12),
          new THREE.MeshPhongMaterial({ color: 0xc5e1a5, shininess: 80 })
        );
        sphere.position.set(
          (i % 2) * 2 - 1,
          (Math.floor(i / 2) % 2) * 2 - 1,
          (Math.floor(i / 4)) * 2 - 1
        );
        cell.add(sphere);
      }
      return cell;
    };

    const createCell24 = () => { // 삼각형 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2;
        const triangle = new THREE.Mesh(
          new THREE.ConeGeometry(0.6, 1.5, 3),
          new THREE.MeshPhongMaterial({ color: 0xffd54f, shininess: 70 })
        );
        triangle.position.set(Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, 0);
        triangle.rotation.z = angle;
        cell.add(triangle);
      }
      return cell;
    };

    const createCell25 = () => { // 도넛 세포
      const cell = new THREE.Group();
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(1.3, 0.5, 16, 32),
        new THREE.MeshPhongMaterial({ color: 0xff8a65, shininess: 70, emissive: 0xff5722, emissiveIntensity: 0.2 })
      );
      cell.add(torus);
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 12, 12),
          new THREE.MeshPhongMaterial({ color: 0xffab91, shininess: 90 })
        );
        dot.position.set(Math.cos(angle) * 1.3, Math.sin(angle) * 1.3, 0);
        cell.add(dot);
      }
      return cell;
    };

    const createCell26 = () => { // 다면체 세포
      const cell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.2, 0),
        new THREE.MeshPhongMaterial({ color: 0x90caf9, shininess: 70 })
      );
      cell.add(body);
      return cell;
    };

    const createCell27 = () => { // 전구 세포
      const cell = new THREE.Group();
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(1.3, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xce93d8, shininess: 90, emissive: 0xba68c8, emissiveIntensity: 0.3 })
      );
      bulb.scale.set(1, 1.3, 1);
      cell.add(bulb);
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.7, 0.8, 16),
        new THREE.MeshPhongMaterial({ color: 0xe1bee7, shininess: 70 })
      );
      base.position.y = -1.5;
      cell.add(base);
      return cell;
    };

    const createCell28 = () => { // 나비 넥타이 세포
      const cell = new THREE.Group();
      const left = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x80cbc4, shininess: 70 })
      );
      left.scale.set(1.5, 1, 0.5);
      left.position.x = -1.2;
      cell.add(left);
      const right = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x80cbc4, shininess: 70 })
      );
      right.scale.set(1.5, 1, 0.5);
      right.position.x = 1.2;
      cell.add(right);
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 16, 16),
        new THREE.MeshPhongMaterial({ color: 0x4db6ac, shininess: 80 })
      );
      cell.add(center);
      return cell;
    };

    const createCell29 = () => { // 바람개비 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2;
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 1.8, 0.2),
          new THREE.MeshPhongMaterial({ color: 0xffab91, shininess: 70 })
        );
        blade.position.set(Math.cos(angle) * 0.9, Math.sin(angle) * 0.9, 0);
        blade.rotation.z = angle + Math.PI / 4;
        cell.add(blade);
      }
      return cell;
    };

    const createCell30 = () => { // 비눗방울 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const bubble = new THREE.Mesh(
          new THREE.SphereGeometry(0.5 + Math.random() * 0.4, 24, 24),
          new THREE.MeshPhongMaterial({ 
            color: 0xa5d6a7, 
            shininess: 100, 
            transparent: true, 
            opacity: 0.7 
          })
        );
        const angle = (i / 7) * Math.PI * 2;
        const radius = 1 + Math.random() * 0.5;
        bubble.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, (Math.random() - 0.5) * 0.5);
        cell.add(bubble);
      }
      return cell;
    };

    const createCell31 = () => { // 나뭇가지 세포
      const cell = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 2, 8),
        new THREE.MeshPhongMaterial({ color: 0xb39ddb, shininess: 70 })
      );
      cell.add(trunk);
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const branch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.1, 1, 6),
          new THREE.MeshPhongMaterial({ color: 0xce93d8, shininess: 60 })
        );
        branch.position.set(Math.cos(angle) * 0.8, Math.sin(angle) * 0.8, (i - 2) * 0.3);
        branch.rotation.set(Math.cos(angle) * Math.PI / 4, Math.sin(angle) * Math.PI / 4, angle);
        cell.add(branch);
      }
      return cell;
    };

    const createCell32 = () => { // 원반 세포
      const cell = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5 - i * 0.2, 1.5 - i * 0.2, 0.2, 32),
          new THREE.MeshPhongMaterial({ color: 0xffe082, shininess: 70 })
        );
        disc.position.z = (i - 2) * 0.3;
        disc.rotation.x = Math.PI / 2;
        cell.add(disc);
      }
      return cell;
    };

    const createCell33 = () => { // DNA 헬릭스
      const cell = new THREE.Group();
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * Math.PI * 4;
        const sphere1 = new THREE.Mesh(
          new THREE.SphereGeometry(0.3, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0x00bcd4, shininess: 80 })
        );
        sphere1.position.set(Math.cos(angle) * 1.2, i * 0.3 - 3, Math.sin(angle) * 1.2);
        cell.add(sphere1);
        
        const sphere2 = new THREE.Mesh(
          new THREE.SphereGeometry(0.3, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0xff4081, shininess: 80 })
        );
        sphere2.position.set(Math.cos(angle + Math.PI) * 1.2, i * 0.3 - 3, Math.sin(angle + Math.PI) * 1.2);
        cell.add(sphere2);
      }
      return cell;
    };

    const createCell34 = () => { // 타원체
      const cell = new THREE.Group();
      const ellipsoid = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0xffd54f, shininess: 70, emissive: 0xffc107, emissiveIntensity: 0.2 })
      );
      ellipsoid.scale.set(1.8, 1.2, 1);
      cell.add(ellipsoid);
      return cell;
    };

    const createCell35 = () => { // 십자가
      const cell = new THREE.Group();
      const material = new THREE.MeshPhongMaterial({ color: 0xe91e63, shininess: 70 });
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3, 0.6), material);
      cell.add(bar1);
      const bar2 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 0.6), material);
      cell.add(bar2);
      const bar3 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 3), material);
      cell.add(bar3);
      return cell;
    };

    const createCell36 = () => { // 방사형 구체
      const cell = new THREE.Group();
      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.8, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x9c27b0, shininess: 80 })
      );
      cell.add(center);
      for (let i = 0; i < 12; i++) {
        const angle1 = (i / 12) * Math.PI * 2;
        for (let j = 0; j < 3; j++) {
          const angle2 = (j / 3) * Math.PI;
          const ray = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8),
            new THREE.MeshPhongMaterial({ color: 0xba68c8 })
          );
          const x = Math.sin(angle2) * Math.cos(angle1) * 1.5;
          const y = Math.cos(angle2) * 1.5;
          const z = Math.sin(angle2) * Math.sin(angle1) * 1.5;
          ray.position.set(x, y, z);
          ray.lookAt(x * 2, y * 2, z * 2);
          cell.add(ray);
        }
      }
      return cell;
    };

    const createCell37 = () => { // 물결 고리
      const cell = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x26c6da })
      );
      cell.add(core);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.5 + i * 0.4, 0.1, 16, 32),
          new THREE.MeshPhongMaterial({ color: 0x00acc1 })
        );
        ring.rotation.x = Math.PI / 2 + Math.sin(i) * 0.3;
        cell.add(ring);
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
      '큰 가시', '이중 링', '별 모양', '삼중 구체',
      '크리스탈', '꽃 모양', '톱니바퀴', '촉수',
      '육각형', '이중 나선', '피라미드', '솜사탕',
      '상자 클러스터', '왕관', '나선', '다이아몬드',
      '버블 클러스터', '별가루', '삼각뿔 클러스터', '눈송이',
      '구슬 체인', '복합 링', '입방체', '삼각형',
      '도넛', '다면체', '전구', '나비 넥타이',
      '바람개비', '비눗방울', '나뭇가지', '원반',
      'DNA 헬릭스', '타원체', '십자가', '방사형 구체',
      '물결 고리', '격자 구체', '얼음 결정', '가시 폭탄',
      '나비', '렌즈', '볼트', '매듭',
      '스파이럴 타워', '하트', '곡선 빔', '반구 조합',
      '원뿔 다발', '팔각 스타', '종', '나선 계단',
      '방패', '꽃잎 링', '쌍둥이 구', '번개',
      '페트리 접시', '물방울', '사면체 집합', '고리 체인',
      '나선형 원반', '크로스 스타', '파도', '원자 모델'
    ];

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
          name: `${cellNames[cellIndex]} 세포`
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
    
    const onMouseDown = (event) => {
      if (event.target.tagName === 'BUTTON') return;
      isDraggingRef.current = true;
      lastMouseRef.current = { x: event.clientX, y: event.clientY };
      if (containerRef.current) {
        containerRef.current.style.cursor = 'grabbing';
      }
    };
    
    const onMouseMove = (event) => {
      if (!isDraggingRef.current) return;
      
      const deltaX = event.clientX - lastMouseRef.current.x;
      const deltaY = event.clientY - lastMouseRef.current.y;
      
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

      {/* 사용 안내 */}
      <div className="absolute bottom-3 left-3 md:bottom-6 md:left-6 bg-white/90 backdrop-blur-sm rounded-xl shadow-xl p-3 md:p-4 max-w-xs md:max-w-md pointer-events-none">
        <p className="text-xs md:text-sm text-gray-700 font-medium">
          💡 <strong>64종의 완전히 다른 세포들!</strong>
        </p>
        <p className="text-[10px] md:text-xs text-gray-500 mt-1 md:mt-2">
          🎨 각 세포마다 독특한 형태와 디자인
        </p>
        <p className="text-[10px] md:text-xs text-gray-500 mt-0.5 md:mt-1">
          📥 각 세포 아래 버튼으로 OBJ/MTL 다운로드
        </p>
        <p className="text-[10px] md:text-xs text-gray-500 mt-0.5 md:mt-1">
          🔍 마우스 휠로 확대/축소 (마우스 위치 기준)
        </p>
        <p className="text-[10px] md:text-xs text-gray-500 mt-0.5 md:mt-1">
          🖱️ 드래그로 화면 이동
        </p>
      </div>
    </div>
  );
}
