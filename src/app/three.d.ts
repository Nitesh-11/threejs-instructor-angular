// Three.js type declarations for CDN usage
declare const THREE: {
  Scene: new () => THREE.Scene;
  PerspectiveCamera: new (fov: number, aspect: number, near: number, far: number) => THREE.PerspectiveCamera;
  WebGLRenderer: new (options?: any) => THREE.WebGLRenderer;
  Group: new () => THREE.Group;
  Mesh: new (geometry: any, material: any) => THREE.Mesh;
  SphereGeometry: new (radius: number, widthSegments?: number, heightSegments?: number, phiStart?: number, phiLength?: number, thetaStart?: number, thetaLength?: number) => THREE.SphereGeometry;
  CylinderGeometry: new (radiusTop: number, radiusBottom: number, height: number, radialSegments?: number) => THREE.CylinderGeometry;
  BoxGeometry: new (width: number, height: number, depth: number) => THREE.BoxGeometry;
  CircleGeometry: new (radius: number, segments?: number) => THREE.CircleGeometry;
  RingGeometry: new (innerRadius: number, outerRadius: number, thetaSegments?: number, phiSegments?: number, thetaStart?: number, thetaLength?: number) => THREE.RingGeometry;
  MeshStandardMaterial: new (options?: any) => THREE.MeshStandardMaterial;
  MeshBasicMaterial: new (options?: any) => THREE.MeshBasicMaterial;
  Color: new (color: number | string) => THREE.Color;
  AmbientLight: new (color: number | string, intensity?: number) => THREE.AmbientLight;
  DirectionalLight: new (color: number | string, intensity?: number) => THREE.DirectionalLight;
  PCFSoftShadowMap: number;
  sRGBEncoding: number;
  ACESFilmicToneMapping: number;

  Scene: {
    new(): {
      add(object: any): void;
      background: any;
    };
  };

  PerspectiveCamera: {
    new(fov: number, aspect: number, near: number, far: number): {
      position: { set(x: number, y: number, z: number): void; };
      lookAt(x: number, y: number, z: number): void;
    };
  };

  WebGLRenderer: {
    new(options?: any): {
      setSize(width: number, height: number): void;
      shadowMap: { enabled: boolean; type: number; };
      outputEncoding: number;
      toneMapping: number;
      toneMappingExposure: number;
      render(scene: any, camera: any): void;
    };
  };

  Group: {
    new(): {
      add(object: any): void;
      position: { set(x: number, y: number, z: number): void; y: number; };
      rotation: { x: number; y: number; z: number; };
      scale: { set(x: number, y: number, z: number): void; x: number; y: number; z: number; };
      getObjectByName(name: string): any;
      name: string;
    };
  };

  Mesh: {
    new(geometry: any, material: any): {
      position: { set(x: number, y: number, z: number): void; x: number; y: number; z: number; };
      rotation: { x: number; y: number; z: number; };
      scale: { set(x: number, y: number, z: number): void; x: number; y: number; z: number; };
      castShadow: boolean;
      receiveShadow: boolean;
      name: string;
      visible: boolean;
      material: any;
    };
  };

  Material: any;
};

declare namespace THREE {
  interface Scene {
    add(object: any): void;
    background: any;
  }

  interface PerspectiveCamera {
    position: { set(x: number, y: number, z: number): void; };
    lookAt(x: number, y: number, z: number): void;
  }

  interface WebGLRenderer {
    setSize(width: number, height: number): void;
    shadowMap: { enabled: boolean; type: number; };
    outputEncoding: number;
    toneMapping: number;
    toneMappingExposure: number;
    render(scene: any, camera: any): void;
  }

  interface Group {
    add(object: any): void;
    position: { set(x: number, y: number, z: number): void; y: number; };
    rotation: { x: number; y: number; z: number; };
    scale: { set(x: number, y: number, z: number): void; x: number; y: number; z: number; };
    getObjectByName(name: string): any;
    name: string;
  }

  interface Mesh {
    position: { set(x: number, y: number, z: number): void; x: number; y: number; z: number; };
    rotation: { x: number; y: number; z: number; };
    scale: { set(x: number, y: number, z: number): void; x: number; y: number; z: number; };
    castShadow: boolean;
    receiveShadow: boolean;
    name: string;
    visible: boolean;
    material: any;
  }

  interface Material {}

  interface SphereGeometry {
    attributes: {
      position: {
        array: Float32Array;
        needsUpdate: boolean;
      };
    };
    computeVertexNormals(): void;
  }

  interface CylinderGeometry {
    attributes: {
      position: {
        array: Float32Array;
        needsUpdate: boolean;
      };
    };
    computeVertexNormals(): void;
  }

  interface BoxGeometry {}
  interface CircleGeometry {}
  interface RingGeometry {}
}
