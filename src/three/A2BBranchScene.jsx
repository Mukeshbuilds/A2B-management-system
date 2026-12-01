import React, { useRef, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Text, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

const STATUS_COLOR = {
  Available: '#25865A',
  Occupied: '#A91D2B',
  Reserved: '#C49A53',
  Cleaning: '#D98A35',
};

function CameraRig({ viewPreset, controlsRef }) {
  const { camera } = useThree();

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    if (viewPreset === 'top') {
      camera.position.set(0, 26, 0.01);
      ctrl.target.set(0, 0, 0);
    } else if (viewPreset === 'kitchen') {
      camera.position.set(-10, 11, 10);
      ctrl.target.set(-5.5, 0.5, -4);
    } else if (viewPreset === 'sweets') {
      camera.position.set(11, 10, 12);
      ctrl.target.set(6, 0.5, 5);
    } else {
      // Default Isometric architectural cutaway view
      camera.position.set(16, 15, 17);
      ctrl.target.set(0, 0, 0);
    }
    ctrl.update();
  }, [viewPreset, camera, controlsRef]);

  return null;
}

function HumanFigure({ position, shirtColor = '#182235', headColor = '#E2B49A', scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      {/* Torso */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.19, 0.55, 8]} />
        <meshStandardMaterial color={shirtColor} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.98, 0]} castShadow>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color={headColor} />
      </mesh>
    </group>
  );
}

function DiningTableMesh({ table, position, isSelected, onSelect }) {
  const color = STATUS_COLOR[table.status] || '#25865A';
  const isOccupied = table.status === 'Occupied';
  const guests = Math.min(4, table.customerCount || 0);

  const chairOffsets = [
    [0, 0, -0.78],
    [0, 0, 0.78],
    [-0.78, 0, 0],
    [0.78, 0, 0],
  ];

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect({ type: 'table', id: table.id });
      }}
    >
      {/* Selection Halo */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.92, 1.08, 24]} />
          <meshBasicMaterial color="#182235" />
        </mesh>
      )}

      {/* Status Floor Pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.88, 20]} />
        <meshStandardMaterial color={color} transparent opacity={0.22} />
      </mesh>

      {/* Table Pedestal & Top */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 0.7, 10]} />
        <meshStandardMaterial color="#373B44" />
      </mesh>
      <RoundedBox args={[1.05, 0.09, 1.05]} radius={0.04} position={[0, 0.72, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.35} />
      </RoundedBox>

      {/* Table Number Label */}
      <Text
        position={[0, 0.8, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.22}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
      >
        {table.tableNumber}
      </Text>

      {/* Chairs & Seated Customers */}
      {chairOffsets.map((off, idx) => (
        <group key={idx} position={off}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.32, 0.42, 0.32]} />
            <meshStandardMaterial color="#6D5A47" />
          </mesh>
          {isOccupied && idx < guests && (
            <HumanFigure
              position={[0, 0.12, 0]}
              shirtColor={idx % 2 === 0 ? '#2B4C7E' : '#8C3B4A'}
              scale={0.78}
            />
          )}
        </group>
      ))}
    </group>
  );
}

function ZoneFloorHighlight({ position, size, color, active }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position}>
      <planeGeometry args={size} />
      <meshStandardMaterial
        color={color}
        transparent
        opacity={active ? 0.22 : 0.07}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

export function A2BBranchScene({
  branch,
  kitchenOrders,
  waitingQueueCount,
  selectedEntity,
  activeZone,
  viewPreset,
  onSelectEntity,
}) {
  const controlsRef = useRef();

  // Compute 5x3 grid positions for 15 tables in Zone 3 (Customer Dining)
  const tablePositions = branch.tables.map((_, idx) => {
    const col = idx % 5;
    const row = Math.floor(idx / 5);
    const x = -4.2 + col * 2.55;
    const z = -0.3 + row * 2.55;
    return [x, 0, z];
  });

  const pendingKds = kitchenOrders.filter((k) => ['Pending', 'Accepted', 'Preparing'].includes(k.status)).length;

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [16, 15, 17], fov: 42 }}
      onPointerMissed={() => onSelectEntity(null)}
    >
      <color attach="background" args={['#EFECE4']} />
      <ambientLight intensity={0.72} />
      <directionalLight
        position={[14, 22, 12]}
        intensity={1.15}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-6, 6, -5]} intensity={0.45} color="#FFDFB0" />

      <CameraRig viewPreset={viewPreset} controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={8}
        maxDistance={34}
      />

      {/* Architectural Cutaway Base Slab */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[21, 0.5, 16]} />
        <meshStandardMaterial color="#DFD8CA" />
      </mesh>
      {/* Main Floor Surface */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20.4, 15.4]} />
        <meshStandardMaterial color="#F7F4ED" />
      </mesh>

      {/* Cutaway Perimeter Walls (Back & Left for clean isometric view) */}
      <mesh position={[0, 1.4, -7.7]} castShadow receiveShadow>
        <boxGeometry args={[20.6, 2.8, 0.25]} />
        <meshStandardMaterial color="#781724" />
      </mesh>
      <mesh position={[-10.2, 1.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.25, 2.8, 15.6]} />
        <meshStandardMaterial color="#182235" />
      </mesh>

      {/* A2B Architectural Facade Signboard */}
      <RoundedBox args={[6.4, 0.85, 0.2]} radius={0.05} position={[0, 2.5, -7.5]}>
        <meshStandardMaterial color="#C49A53" />
      </RoundedBox>
      <Text position={[0, 2.5, -7.36]} fontSize={0.42} color="#182235" anchorX="center" anchorY="middle">
        A2B NEXUS • {branch.city.toUpperCase()}
      </Text>

      {/* ================= ZONE 2: KITCHEN (Back Left) ================= */}
      <group
        position={[-5.4, 0, -4.6]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity({ type: 'zone', id: 'kitchen' });
        }}
      >
        <ZoneFloorHighlight
          position={[0, 0.02, 0]}
          size={[8.2, 5.2]}
          color="#D98A35"
          active={activeZone === 'kitchen' || selectedEntity?.id === 'kitchen'}
        />
        {/* Stoves & Prep Counters */}
        <RoundedBox args={[7.2, 0.9, 1.1]} radius={0.05} position={[0, 0.45, -1.7]} castShadow>
          <meshStandardMaterial color="#58606E" metalness={0.4} roughness={0.35} />
        </RoundedBox>
        {/* Cooking Burners / Glow */}
        {[-2.2, -0.7, 0.8, 2.3].map((bx, i) => (
          <mesh key={i} position={[bx, 0.93, -1.7]}>
            <cylinderGeometry args={[0.28, 0.28, 0.05, 12]} />
            <meshStandardMaterial
              color={pendingKds > i ? '#E04F26' : '#2E323A'}
              emissive={pendingKds > i ? '#A91D2B' : '#000000'}
              emissiveIntensity={0.6}
            />
          </mesh>
        ))}
        {/* Prep Island */}
        <RoundedBox args={[5.8, 0.85, 1.1]} radius={0.05} position={[0, 0.43, 0.7]} castShadow>
          <meshStandardMaterial color="#B7BDC6" metalness={0.3} roughness={0.4} />
        </RoundedBox>
        {/* Chef Figures */}
        <HumanFigure position={[-1.6, 0, -0.5]} shirtColor="#FFFFFF" />
        <HumanFigure position={[1.2, 0, -0.5]} shirtColor="#FFFFFF" />
        <Text position={[0, 1.65, -2.2]} fontSize={0.34} color="#202329" anchorX="center">
          KITCHEN ({pendingKds} ACTIVE)
        </Text>
      </group>

      {/* ================= ZONE 5: FOOD DEPARTMENT PASS-THROUGH (Back Right) ================= */}
      <group
        position={[4.6, 0, -4.6]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity({ type: 'zone', id: 'food' });
        }}
      >
        <ZoneFloorHighlight
          position={[0, 0.02, 0]}
          size={[8.8, 5.2]}
          color="#A91D2B"
          active={activeZone === 'food' || selectedEntity?.id === 'food'}
        />
        <RoundedBox args={[7.4, 0.95, 1.4]} radius={0.05} position={[0, 0.48, -0.4]} castShadow>
          <meshStandardMaterial color="#A91D2B" />
        </RoundedBox>
        {/* Hot Food Serving Trays */}
        {[-2.4, -1.2, 0, 1.2, 2.4].map((tx, i) => (
          <mesh key={i} position={[tx, 1.0, -0.4]}>
            <boxGeometry args={[0.85, 0.12, 0.9]} />
            <meshStandardMaterial color="#D9D4C7" metalness={0.5} />
          </mesh>
        ))}
        <HumanFigure position={[0, 0, -1.6]} shirtColor="#C49A53" />
        <Text position={[0, 1.65, -1.4]} fontSize={0.34} color="#202329" anchorX="center">
          FOOD SERVING ZONE
        </Text>
      </group>

      {/* ================= ZONE 3: CUSTOMER DINING (15 Tables, Center) ================= */}
      <group>
        <ZoneFloorHighlight
          position={[0.9, 0.012, 2.2]}
          size={[13.2, 8.2]}
          color="#25865A"
          active={activeZone === 'dining'}
        />
        {branch.tables.map((t, idx) => (
          <DiningTableMesh
            key={t.id}
            table={t}
            position={tablePositions[idx]}
            isSelected={selectedEntity?.type === 'table' && selectedEntity?.id === t.id}
            onSelect={onSelectEntity}
          />
        ))}
      </group>

      {/* ================= ZONE 4: SWEETS DEPARTMENT (Front Right) ================= */}
      <group
        position={[7.9, 0, 2.4]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity({ type: 'zone', id: 'sweets' });
        }}
      >
        <ZoneFloorHighlight
          position={[0, 0.02, 0]}
          size={[3.4, 7.6]}
          color="#C49A53"
          active={activeZone === 'sweets' || selectedEntity?.id === 'sweets'}
        />
        {/* Glass Sweets Display Counters */}
        <RoundedBox args={[1.35, 0.7, 6.2]} radius={0.04} position={[0.4, 0.35, 0]} castShadow>
          <meshStandardMaterial color="#781724" />
        </RoundedBox>
        <mesh position={[0.4, 0.98, 0]}>
          <boxGeometry args={[1.25, 0.55, 6.0]} />
          <meshStandardMaterial color="#E6F4F1" transparent opacity={0.48} roughness={0.1} />
        </mesh>
        {/* Colorful Sweets Trays Inside Glass */}
        {[-2.2, -1.1, 0, 1.1, 2.2].map((sz, i) => (
          <mesh key={i} position={[0.4, 0.8, sz]}>
            <boxGeometry args={[0.85, 0.14, 0.78]} />
            <meshStandardMaterial
              color={['#E6A13C', '#F2C94C', '#D96B27', '#F5E6CA', '#C87D32'][i]}
            />
          </mesh>
        ))}
        <HumanFigure position={[1.3, 0, 0]} shirtColor="#C49A53" />
        <Text
          position={[0.4, 1.65, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          fontSize={0.32}
          color="#781724"
          anchorX="center"
        >
          SWEETS SHOWCASE
        </Text>
      </group>

      {/* ================= ZONE 1: BILLING COUNTERS (Front Left) ================= */}
      <group position={[-7.6, 0, 2.4]}>
        <ZoneFloorHighlight
          position={[0, 0.02, 0]}
          size={[3.5, 7.6]}
          color="#182235"
          active={activeZone === 'billing'}
        />
        {branch.counters.map((counter, idx) => {
          const zPos = idx === 0 ? -1.8 : 1.8;
          const isSel = selectedEntity?.type === 'counter' && selectedEntity?.id === counter.id;
          return (
            <group
              key={counter.id}
              position={[0, 0, zPos]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity({ type: 'counter', id: counter.id });
              }}
            >
              {isSel && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
                  <ringGeometry args={[1.2, 1.38, 24]} />
                  <meshBasicMaterial color="#A91D2B" />
                </mesh>
              )}
              <RoundedBox args={[1.3, 0.95, 2.2]} radius={0.05} position={[-0.3, 0.48, 0]} castShadow>
                <meshStandardMaterial color="#182235" />
              </RoundedBox>
              {/* POS Terminal Monitor */}
              <mesh position={[-0.1, 1.15, 0]}>
                <boxGeometry args={[0.12, 0.36, 0.48]} />
                <meshStandardMaterial color="#25865A" emissive="#25865A" emissiveIntensity={0.35} />
              </mesh>
              {/* Cashier */}
              <HumanFigure position={[-1.2, 0, 0]} shirtColor="#A91D2B" />
              {/* Waiting Guest Indicators */}
              {idx === 0 &&
                Array.from({ length: Math.min(3, waitingQueueCount) }).map((_, qi) => (
                  <HumanFigure
                    key={qi}
                    position={[0.85 + qi * 0.55, 0, 0]}
                    shirtColor="#4B5563"
                    scale={0.82}
                  />
                ))}
              <Text
                position={[-0.3, 1.65, 0]}
                rotation={[0, Math.PI / 2, 0]}
                fontSize={0.28}
                color="#182235"
                anchorX="center"
              >
                POS {counter.id}
              </Text>
            </group>
          );
        })}
      </group>
    </Canvas>
  );
}
