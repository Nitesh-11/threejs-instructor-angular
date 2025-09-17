import { Component, signal, ViewChild, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

declare const THREE: any;

interface VoiceCommand {
  keyword: string;
  label: string;
  instruction: string;
  audioFile: string;
}

interface LogEntry {
  timestamp: Date;
  action: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent implements OnInit, AfterViewInit {
  @ViewChild('threeCanvas', { static: false }) threeCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('audioCanvas', { static: false }) audioCanvas!: ElementRef<HTMLCanvasElement>;

  protected readonly title = signal('Aircraft Crew 3D');
  protected readonly isListening = signal(false);
  protected readonly voiceStatus = signal('Click to start voice recognition');
  protected readonly lastCommand = signal('');
  protected readonly currentInstruction = signal('');
  protected readonly currentAudio = signal<HTMLAudioElement | null>(null);
  protected readonly activityLog = signal<LogEntry[]>([]);

  private recognition: any = null;
  private scene: any;
  private camera: any;
  private renderer: any;
  private avatar: any;
  private animationId: number | null = null;
  private audioContext: AudioContext | null = null;
  private audioAnalyser: AnalyserNode | null = null;
  private mixer: any = null;
  
  // Facial animation references
  private mouthMesh: any = null;
  private jawBone: any = null;
  private lipSyncTargets: any = {};

  public availableCommands: VoiceCommand[] = [
    {
      keyword: 'turbulence',
      label: 'Turbulence Warning',
      instruction: 'Ladies and gentlemen, we are experiencing some turbulence. Please return to your seats and fasten your seatbelts.',
      audioFile: 'assets/audio/turbulence.mp3'
    },
    {
      keyword: 'seatbelt',
      label: 'Seatbelt Sign',
      instruction: 'The captain has turned on the seatbelt sign. Please return to your seats and fasten your seatbelts.',
      audioFile: 'assets/audio/seatbelt.mp3'
    },
    {
      keyword: 'landing',
      label: 'Prepare for Landing',
      instruction: 'Ladies and gentlemen, we are beginning our descent. Please ensure your seatbacks and tray tables are in their upright position.',
      audioFile: 'assets/audio/landing.mp3'
    },
    {
      keyword: 'safety',
      label: 'Safety Demonstration',
      instruction: 'Please direct your attention to the safety demonstration. Your nearest exit may be behind you.',
      audioFile: 'assets/audio/safety.mp3'
    }
  ];

  ngOnInit() {
    this.initializeSpeechRecognition();
    this.initializeAudioContext();
  }

  ngAfterViewInit() {
    this.initializeThreeJS();
  }

  private initializeSpeechRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';

      this.recognition.onstart = () => {
        this.voiceStatus.set('Listening for commands...');
        this.addLogEntry('Voice recognition started');
      };

      this.recognition.onresult = (event: any) => {
        const command = event.results[0][0].transcript.toLowerCase().trim();
        this.lastCommand.set(command);
        this.processVoiceCommand(command);
      };

      this.recognition.onerror = (event: any) => {
        this.voiceStatus.set(`Error: ${event.error}`);
        this.isListening.set(false);
        this.addLogEntry(`Voice recognition error: ${event.error}`);
      };

      this.recognition.onend = () => {
        this.isListening.set(false);
        this.voiceStatus.set('Voice recognition stopped');
      };
    } else {
      this.voiceStatus.set('Speech recognition not supported');
    }
  }

  private initializeAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.audioAnalyser = this.audioContext.createAnalyser();
      this.audioAnalyser.fftSize = 256;
    } catch (error) {
      console.error('Web Audio API not supported:', error);
    }
  }

  private initializeThreeJS() {
    if (!this.threeCanvas) return;

    // Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0a);

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(
      60,
      this.threeCanvas.nativeElement.clientWidth / this.threeCanvas.nativeElement.clientHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 1, 4);
    this.camera.lookAt(0, 1, 0);

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({ 
      canvas: this.threeCanvas.nativeElement,
      antialias: true,
      alpha: true 
    });
    this.renderer.setSize(
      this.threeCanvas.nativeElement.clientWidth, 
      this.threeCanvas.nativeElement.clientHeight
    );
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Create realistic human avatar
    this.createRealisticHumanAvatar();

    // Professional lighting setup (Apple Persona style)
    this.setupProfessionalLighting();

    // Start animation loop
    this.animate();
    this.addLogEntry('Realistic human avatar system initialized');
  }

  private createRealisticHumanAvatar() {
    // Try to load a realistic 3D model first
    this.loadRealisticGLTFModel();
  }

  private loadRealisticGLTFModel() {
    if (!THREE.GLTFLoader) {
      console.log('GLTFLoader not available, creating procedural avatar');
      this.createProceduralRealisticAvatar();
      return;
    }

    const loader = new THREE.GLTFLoader();
    
    // Use publicly available realistic human models
    const modelUrls = [
      'https://threejs.org/examples/models/gltf/Soldier.glb',
      'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/Soldier.glb'
    ];

    let currentUrlIndex = 0;
    
    const tryLoadModel = () => {
      if (currentUrlIndex >= modelUrls.length) {
        console.log('All model URLs failed, creating procedural avatar');
        this.createProceduralRealisticAvatar();
        return;
      }

      console.log(`Attempting to load model: ${modelUrls[currentUrlIndex]}`);
      
      loader.load(
        modelUrls[currentUrlIndex],
        (gltf: any) => {
          console.log('Successfully loaded realistic human model!');
          
          this.avatar = gltf.scene;
          this.avatar.scale.set(2, 2, 2);
          this.avatar.position.set(0, -1, 0);
          
          // Enable shadows and improve materials
          this.avatar.traverse((child: any) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
              
              // Improve material for realism
              if (child.material) {
                child.material.roughness = 0.7;
                child.material.metalness = 0.1;
              }
            }
          });
          
          this.scene.add(this.avatar);
          
          // Setup animations if available
          if (gltf.animations && gltf.animations.length) {
            this.mixer = new THREE.AnimationMixer(this.avatar);
            const action = this.mixer.clipAction(gltf.animations[0]);
            action.play();
          }
          
          this.addLogEntry('Loaded realistic 3D human model');
          this.setupFacialAnimationTargets();
        },
        (progress: any) => {
          const percent = (progress.loaded / progress.total * 100);
          console.log(`Loading progress: ${percent.toFixed(1)}%`);
        },
        (error: any) => {
          console.log(`Model loading failed:`, error);
          currentUrlIndex++;
          tryLoadModel();
        }
      );
    };
    
    tryLoadModel();
  }

  private createProceduralRealisticAvatar() {
    console.log('Creating procedural realistic human avatar');
    
    const humanGroup = new THREE.Group();
    
    // Realistic human materials inspired by Apple Personas
    const skinMaterial = new THREE.MeshStandardMaterial({
      color: 0xfad7b5, // Softer, more natural skin tone
      roughness: 0.55, // Slightly smoother
      metalness: 0.18,
      transparent: false
    });

    const uniformMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a237e, // Navy blue pilot uniform
      roughness: 0.4,
      metalness: 0.15
    });

    const hairMaterial = new THREE.MeshStandardMaterial({
      color: 0x2d1b14,
      roughness: 0.95,
      metalness: 0.0
    });

    // Create realistic human head with proper proportions
    this.createRealisticHead(humanGroup, skinMaterial, hairMaterial);
    
    // Create professional uniform body
    this.createUniformBody(humanGroup, skinMaterial, uniformMaterial);
    
    // Create limbs
    this.createLimbs(humanGroup, skinMaterial, uniformMaterial);

    // Position the avatar
    humanGroup.position.set(0, -0.5, 0);
    humanGroup.scale.set(1, 1, 1);
    humanGroup.name = 'proceduralHuman';

    // Enable shadows
    humanGroup.traverse((child: any) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    this.avatar = humanGroup;
    this.scene.add(this.avatar);
    
    this.addLogEntry('Created procedural realistic human avatar');
    this.setupFacialAnimationTargets();
  }

  private createRealisticHead(group: any, skinMaterial: any, hairMaterial: any) {
    // Head with improved human-like proportions
    const headGeometry = new THREE.SphereGeometry(0.41, 40, 40);
    const positions = headGeometry.attributes.position;
    const vertex = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i);
      const distance = vertex.length();
      const normalizedY = vertex.y / distance;
      const normalizedX = vertex.x / distance;
      // More oval, less round
      vertex.x *= 0.92;
      // Subtle jaw and cheekbone
      if (normalizedY > 0.3) vertex.z += 0.06;
      if (normalizedY < -0.25) vertex.x *= 0.8;
      // Chin
      if (normalizedY < -0.35) vertex.z += 0.04;
      // Cheekbones
      if (normalizedY > 0.15 && Math.abs(normalizedX) > 0.2) vertex.x *= 1.05;
      positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    positions.needsUpdate = true;
    headGeometry.computeVertexNormals();
    const head = new THREE.Mesh(headGeometry, skinMaterial);
    head.position.set(0, 1.5, 0);
    head.name = 'humanHead';
    group.add(head);

    // Neck
    const neckGeometry = new THREE.CylinderGeometry(0.12, 0.14, 0.2, 16);
    const neck = new THREE.Mesh(neckGeometry, skinMaterial);
    neck.position.set(0, 1.2, 0);
    group.add(neck);

    // Hair
    const hairGeometry = new THREE.SphereGeometry(0.42, 24, 24);
    const hairPositions = hairGeometry.attributes.position;
    const hairVertex = new THREE.Vector3();
    
    for (let i = 0; i < hairPositions.count; i++) {
      hairVertex.fromBufferAttribute(hairPositions, i);
      const normalizedY = hairVertex.y / 0.42;
      
      if (normalizedY < 0) {
        hairVertex.multiplyScalar(Math.max(0, normalizedY + 0.8));
      }
      
      hairPositions.setXYZ(i, hairVertex.x, hairVertex.y, hairVertex.z);
    }
    
    hairPositions.needsUpdate = true;
    hairGeometry.computeVertexNormals();
    
    const hair = new THREE.Mesh(hairGeometry, hairMaterial);
    hair.position.set(0, 1.55, 0);
    group.add(hair);

    // Facial features
    this.createFacialFeatures(group, skinMaterial);
  }

  private createFacialFeatures(group: any, skinMaterial: any) {
  // Eyes
  const eyeGeometry = new THREE.SphereGeometry(0.062, 18, 18);
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08 });
  const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  leftEye.position.set(-0.13, 1.53, 0.33);
  leftEye.name = 'leftEye';
  group.add(leftEye);
  const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  rightEye.position.set(0.13, 1.53, 0.33);
  rightEye.name = 'rightEye';
  group.add(rightEye);

  // Irises (slightly larger, blue)
  const irisGeometry = new THREE.CircleGeometry(0.028, 18);
  const irisMaterial = new THREE.MeshStandardMaterial({ color: 0x2a4d7a });
  const leftIris = new THREE.Mesh(irisGeometry, irisMaterial);
  leftIris.position.set(-0.13, 1.53, 0.36);
  leftIris.rotation.x = -Math.PI / 2;
  group.add(leftIris);
  const rightIris = new THREE.Mesh(irisGeometry, irisMaterial);
  rightIris.position.set(0.13, 1.53, 0.36);
  rightIris.rotation.x = -Math.PI / 2;
  group.add(rightIris);

  // Eyebrows
  const browGeometry = new THREE.BoxGeometry(0.08, 0.012, 0.012);
  const browMaterial = new THREE.MeshStandardMaterial({ color: 0x2d1b14 });
  const leftBrow = new THREE.Mesh(browGeometry, browMaterial);
  leftBrow.position.set(-0.13, 1.57, 0.31);
  leftBrow.rotation.z = 0.18;
  group.add(leftBrow);
  const rightBrow = new THREE.Mesh(browGeometry, browMaterial);
  rightBrow.position.set(0.13, 1.57, 0.31);
  rightBrow.rotation.z = -0.18;
  group.add(rightBrow);

  // Nose
  const noseGeometry = new THREE.SphereGeometry(0.027, 14, 14);
  const nose = new THREE.Mesh(noseGeometry, skinMaterial);
  nose.position.set(0, 1.50, 0.36);
  group.add(nose);

  // Mouth (slightly wider, more natural)
  const mouthGeometry = new THREE.TorusGeometry(0.045, 0.012, 8, 32, Math.PI);
  const mouthMaterial = new THREE.MeshStandardMaterial({ color: 0xb94a3a, roughness: 0.3 });
  const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);
  mouth.position.set(0, 1.47, 0.34);
  mouth.rotation.x = Math.PI / 2.1;
  group.add(mouth);

    // Pupils
    const pupilGeometry = new THREE.CircleGeometry(0.012, 12);
    const pupilMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
    
    const leftPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
    leftPupil.position.set(-0.14, 1.52, 0.361);
    leftPupil.name = 'leftPupil';
    group.add(leftPupil);
    
    const rightPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
  rightPupil.position.set(0.14, 1.52, 0.361);
  rightPupil.name = 'rightPupil';
  group.add(rightPupil);
  }

  private createAdvancedMouth(group: any) {
    // Advanced mouth for lip sync animation
    const mouthGroup = new THREE.Group();
    
    const lipMaterial = new THREE.MeshStandardMaterial({
      color: 0xb85555,
      roughness: 0.4,
      metalness: 0.05
    });

    // Upper lip
    const upperLipGeometry = new THREE.TorusGeometry(0.06, 0.01, 8, 16, Math.PI);
    const upperLip = new THREE.Mesh(upperLipGeometry, lipMaterial);
    upperLip.position.set(0, 0.015, 0);
    upperLip.rotation.z = Math.PI;
    upperLip.name = 'upperLip';
    mouthGroup.add(upperLip);

    // Lower lip (animated for speech)
    const lowerLipGeometry = new THREE.TorusGeometry(0.06, 0.01, 8, 16, Math.PI);
    const lowerLip = new THREE.Mesh(lowerLipGeometry, lipMaterial);
    lowerLip.position.set(0, -0.015, 0);
    lowerLip.name = 'lowerLip';
    mouthGroup.add(lowerLip);

    // Mouth interior
    const mouthInteriorGeometry = new THREE.CircleGeometry(0.045, 16);
    const mouthInteriorMaterial = new THREE.MeshBasicMaterial({
      color: 0x2a1815,
      transparent: true,
      opacity: 0
    });
    const mouthInterior = new THREE.Mesh(mouthInteriorGeometry, mouthInteriorMaterial);
    mouthInterior.position.set(0, 0, -0.01);
    mouthInterior.name = 'mouthInterior';
    mouthGroup.add(mouthInterior);

    // Teeth
    const teethGeometry = new THREE.BoxGeometry(0.08, 0.015, 0.008);
    const teethMaterial = new THREE.MeshStandardMaterial({
      color: 0xfaf8f5,
      roughness: 0.2
    });
    const teeth = new THREE.Mesh(teethGeometry, teethMaterial);
    teeth.position.set(0, 0.008, -0.01);
    teeth.name = 'teeth';
    teeth.visible = false;
    mouthGroup.add(teeth);

    mouthGroup.position.set(0, 1.4, 0.35);
    mouthGroup.name = 'advancedMouth';
    
    // Store reference for lip sync
    this.mouthMesh = mouthGroup;
    
    group.add(mouthGroup);
  }

  private createUniformBody(group: any, skinMaterial: any, uniformMaterial: any) {
    // Torso
    const torsoGeometry = new THREE.CylinderGeometry(0.25, 0.3, 0.8, 16);
    const torso = new THREE.Mesh(torsoGeometry, uniformMaterial);
    torso.position.set(0, 0.3, 0);
    group.add(torso);

    // Add uniform details
    this.addUniformDetails(group, uniformMaterial);
  }

  private addUniformDetails(group: any, uniformMaterial: any) {
    // Collar
    const collarGeometry = new THREE.CylinderGeometry(0.18, 0.2, 0.08, 16);
    const collarMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const collar = new THREE.Mesh(collarGeometry, collarMaterial);
    collar.position.set(0, 0.66, 0);
    group.add(collar);

    // Captain stripes
    const goldMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      roughness: 0.2,
      metalness: 0.8
    });

    for (let i = 0; i < 3; i++) {
      const stripeGeometry = new THREE.BoxGeometry(0.015, 0.25, 0.015);
      const stripe = new THREE.Mesh(stripeGeometry, goldMaterial);
      stripe.position.set(-0.22 + (i * 0.02), 0.2, 0.25);
      group.add(stripe);
    }

    // Wings badge
    const wingsGeometry = new THREE.BoxGeometry(0.15, 0.04, 0.003);
    const wings = new THREE.Mesh(wingsGeometry, goldMaterial);
    wings.position.set(0.1, 0.45, 0.251);
    group.add(wings);

    // Cap
    const capVisorGeometry = new THREE.CylinderGeometry(0.28, 0.28, 0.015, 20);
    const capVisorMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
    const capVisor = new THREE.Mesh(capVisorGeometry, capVisorMaterial);
    capVisor.position.set(0, 1.8, 0);
    group.add(capVisor);

    const capCrownGeometry = new THREE.CylinderGeometry(0.24, 0.24, 0.1, 16);
    const capCrown = new THREE.Mesh(capCrownGeometry, uniformMaterial);
    capCrown.position.set(0, 1.85, 0);
    group.add(capCrown);
  }

  private createLimbs(group: any, skinMaterial: any, uniformMaterial: any) {
    // Arms
    const upperArmGeometry = new THREE.CylinderGeometry(0.05, 0.06, 0.3, 12);
    
    const leftUpperArm = new THREE.Mesh(upperArmGeometry, uniformMaterial);
    leftUpperArm.position.set(-0.32, 0.45, 0);
    leftUpperArm.rotation.z = 0.2;
    group.add(leftUpperArm);
    
    const rightUpperArm = new THREE.Mesh(upperArmGeometry, uniformMaterial);
    rightUpperArm.position.set(0.32, 0.45, 0);
    rightUpperArm.rotation.z = -0.2;
    group.add(rightUpperArm);

    const forearmGeometry = new THREE.CylinderGeometry(0.04, 0.05, 0.25, 12);
    
    const leftForearm = new THREE.Mesh(forearmGeometry, uniformMaterial);
    leftForearm.position.set(-0.5, 0.2, 0.1);
    leftForearm.rotation.z = 0.3;
    group.add(leftForearm);
    
    const rightForearm = new THREE.Mesh(forearmGeometry, uniformMaterial);
    rightForearm.position.set(0.5, 0.2, 0.1);
    rightForearm.rotation.z = -0.3;
    group.add(rightForearm);

    // Hands
    const handGeometry = new THREE.BoxGeometry(0.08, 0.05, 0.12);
    
    const leftHand = new THREE.Mesh(handGeometry, skinMaterial);
    leftHand.position.set(-0.6, 0.08, 0.18);
    group.add(leftHand);
    
    const rightHand = new THREE.Mesh(handGeometry, skinMaterial);
    rightHand.position.set(0.6, 0.08, 0.18);
    group.add(rightHand);

    // Legs
    const thighGeometry = new THREE.CylinderGeometry(0.06, 0.08, 0.4, 12);
    
    const leftThigh = new THREE.Mesh(thighGeometry, uniformMaterial);
    leftThigh.position.set(-0.1, -0.25, 0);
    group.add(leftThigh);
    
    const rightThigh = new THREE.Mesh(thighGeometry, uniformMaterial);
    rightThigh.position.set(0.1, -0.25, 0);
    group.add(rightThigh);

    const calfGeometry = new THREE.CylinderGeometry(0.05, 0.06, 0.3, 12);
    
    const leftCalf = new THREE.Mesh(calfGeometry, uniformMaterial);
    leftCalf.position.set(-0.1, -0.6, 0);
    group.add(leftCalf);
    
    const rightCalf = new THREE.Mesh(calfGeometry, uniformMaterial);
    rightCalf.position.set(0.1, -0.6, 0);
    group.add(rightCalf);

    // Shoes
    const shoeGeometry = new THREE.BoxGeometry(0.08, 0.04, 0.2);
    const shoeMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
    
    const leftShoe = new THREE.Mesh(shoeGeometry, shoeMaterial);
    leftShoe.position.set(-0.1, -0.8, 0.05);
    group.add(leftShoe);
    
    const rightShoe = new THREE.Mesh(shoeGeometry, shoeMaterial);
    rightShoe.position.set(0.1, -0.8, 0.05);
    group.add(rightShoe);
  }

  private setupProfessionalLighting() {
    // Apple Persona-inspired lighting setup
    const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
    this.scene.add(ambientLight);

    // Key light (main)
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(2, 3, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    this.scene.add(keyLight);

    // Fill light
    const fillLight = new THREE.DirectionalLight(0x4477ff, 0.4);
    fillLight.position.set(-3, 2, 3);
    this.scene.add(fillLight);

    // Rim light
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.6);
    rimLight.position.set(0, 4, -3);
    this.scene.add(rimLight);

    // Atmospheric fog
    this.scene.fog = new THREE.Fog(0x000000, 6, 20);
  }

  private setupFacialAnimationTargets() {
    // Setup facial animation targets for lip sync
    if (this.avatar && this.mouthMesh) {
      this.lipSyncTargets = {
        mouth: this.mouthMesh,
        upperLip: this.mouthMesh.getObjectByName('upperLip'),
        lowerLip: this.mouthMesh.getObjectByName('lowerLip'),
        mouthInterior: this.mouthMesh.getObjectByName('mouthInterior'),
        teeth: this.mouthMesh.getObjectByName('teeth')
      };
      
      console.log('Facial animation targets setup complete');
    }
  }

  private animate() {
    this.animationId = requestAnimationFrame(() => this.animate());
    
    if (this.avatar) {
      const time = Date.now() * 0.001;
      
      // Subtle breathing animation
      this.avatar.scale.y = 1.0 + Math.sin(time * 2.1) * 0.006;
      
      // Natural idle movements
      this.avatar.rotation.z = Math.sin(time * 0.6) * 0.01;
      this.avatar.rotation.y = Math.cos(time * 0.4) * 0.008;
      
      // Head movements when not speaking
      const head = this.avatar.getObjectByName('humanHead');
      if (head && !this.currentAudio()) {
        head.rotation.y = Math.sin(time * 0.35) * 0.05;
        head.rotation.x = Math.cos(time * 0.45) * 0.03;
      }
      
      // Blinking
      if (!this.currentAudio() && Math.random() < 0.002) {
        this.performBlink();
      }
    }

    // Lip sync animation
    if (this.currentAudio() && this.audioAnalyser && this.lipSyncTargets.mouth) {
      this.performLipSync();
      this.updateAudioVisualization();
    }

    // Update model animations
    if (this.mixer) {
      this.mixer.update(0.016);
    }

    this.renderer.render(this.scene, this.camera);
  }

  private performLipSync() {
    if (!this.audioAnalyser || !this.lipSyncTargets.mouth) return;

    const dataArray = new Uint8Array(this.audioAnalyser.frequencyBinCount);
    this.audioAnalyser.getByteFrequencyData(dataArray);
    
    // Calculate audio amplitude
    const amplitude = dataArray.reduce((a, b) => a + b) / dataArray.length;
    const normalizedAmplitude = Math.min(amplitude / 120, 1);

    // Advanced lip sync based on frequency analysis
    const lowFreq = dataArray.slice(0, 8).reduce((a, b) => a + b) / 8 / 255;
    const midFreq = dataArray.slice(8, 32).reduce((a, b) => a + b) / 24 / 255;
    
    if (normalizedAmplitude > 0.05) {
      // Active speech
      const jawDrop = normalizedAmplitude * 0.12;
      const mouthWidth = 1 + (midFreq * 0.3);
      
      // Animate lower lip
      if (this.lipSyncTargets.lowerLip) {
        this.lipSyncTargets.lowerLip.position.y = -0.015 - jawDrop;
        this.lipSyncTargets.lowerLip.scale.x = mouthWidth;
      }
      
      // Show mouth interior during speech
      if (this.lipSyncTargets.mouthInterior) {
        this.lipSyncTargets.mouthInterior.material.opacity = Math.min(normalizedAmplitude * 0.6, 0.5);
        this.lipSyncTargets.mouthInterior.scale.set(mouthWidth, 1 + normalizedAmplitude * 0.3, 1);
      }
      
      // Show teeth for strong sounds
      if (this.lipSyncTargets.teeth && normalizedAmplitude > 0.12) {
        this.lipSyncTargets.teeth.visible = true;
        this.lipSyncTargets.teeth.scale.x = mouthWidth * 0.9;
      }
      
      // Overall mouth scaling
      this.lipSyncTargets.mouth.scale.set(mouthWidth, 1 + normalizedAmplitude * 0.2, 1);
      
    } else {
      // Return to rest position
      if (this.lipSyncTargets.lowerLip) {
        this.lipSyncTargets.lowerLip.position.y = THREE.MathUtils.lerp(this.lipSyncTargets.lowerLip.position.y, -0.015, 0.1);
        this.lipSyncTargets.lowerLip.scale.x = THREE.MathUtils.lerp(this.lipSyncTargets.lowerLip.scale.x, 1, 0.1);
      }
      
      if (this.lipSyncTargets.mouthInterior) {
        this.lipSyncTargets.mouthInterior.material.opacity = THREE.MathUtils.lerp(this.lipSyncTargets.mouthInterior.material.opacity, 0, 0.12);
        this.lipSyncTargets.mouthInterior.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
      }
      
      if (this.lipSyncTargets.teeth) {
        this.lipSyncTargets.teeth.visible = false;
      }
      
      this.lipSyncTargets.mouth.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
    }
  }

  private performBlink() {
    const eyes = ['leftEye', 'rightEye', 'leftIris', 'rightIris', 'leftPupil', 'rightPupil'];
    
    eyes.forEach(eyeName => {
      const eye = this.avatar.getObjectByName(eyeName);
      if (eye) {
        eye.scale.y = 0.1;
        setTimeout(() => {
          eye.scale.y = 1;
        }, 120);
      }
    });
  }

  private updateAudioVisualization() {
    if (!this.audioAnalyser || !this.audioCanvas) return;

    const canvas = this.audioCanvas.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = this.audioAnalyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    this.audioAnalyser.getByteFrequencyData(dataArray);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const barWidth = (canvas.width / bufferLength) * 2.5;
    let barHeight;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      barHeight = dataArray[i] / 255 * canvas.height * 0.8;
      
      const hue = (i / bufferLength) * 240 + 120;
      const saturation = Math.min(100, 50 + (barHeight / canvas.height) * 50);
      const lightness = Math.min(80, 30 + (barHeight / canvas.height) * 50);
      
      ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
      ctx.fillRect(x, canvas.height - barHeight, barWidth - 1, barHeight);
      
      x += barWidth + 1;
    }
  }

  public toggleVoiceRecognition() {
    if (!this.recognition) {
      this.voiceStatus.set('Speech recognition not available in this browser');
      return;
    }

    if (this.isListening()) {
      this.recognition.stop();
    } else {
      this.isListening.set(true);
      try {
        this.recognition.start();
      } catch (error) {
        this.voiceStatus.set('Error starting voice recognition');
        this.isListening.set(false);
      }
    }
  }

  public executeCommand(keyword: string) {
    this.processVoiceCommand(keyword);
  }

  private processVoiceCommand(command: string) {
    const matchedCommand = this.availableCommands.find(cmd => 
      command.includes(cmd.keyword) || cmd.keyword === command
    );

    if (matchedCommand) {
      this.currentInstruction.set(matchedCommand.instruction);
      this.playInstructionAudio(matchedCommand);
      this.addLogEntry(`Executed command: ${matchedCommand.label}`);
      this.voiceStatus.set(`Command recognized: ${matchedCommand.label}`);
    } else {
      this.voiceStatus.set(`Command "${command}" not recognized`);
      this.addLogEntry(`Unrecognized command: ${command}`);
      
      const suggestions = this.availableCommands
        .filter(cmd => cmd.keyword.includes(command.substring(0, 3)) || command.includes(cmd.keyword.substring(0, 3)))
        .map(cmd => cmd.keyword);
      
      if (suggestions.length > 0) {
        this.voiceStatus.set(`Did you mean: ${suggestions.join(', ')}?`);
      }
    }
  }

  private playInstructionAudio(command: VoiceCommand) {
    if (this.currentAudio()) {
      this.currentAudio()!.pause();
      this.currentAudio.set(null);
    }

    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(command.instruction);
      utterance.rate = 0.85;
      utterance.pitch = 1.1;
      utterance.volume = 0.9;

      const voices = speechSynthesis.getVoices();
      const preferredVoice = voices.find(voice => 
        voice.name.toLowerCase().includes('female') || 
        voice.name.toLowerCase().includes('woman') ||
        voice.lang.includes('en-US')
      );
      
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => {
        this.addLogEntry(`Playing instruction: ${command.label}`);
        this.simulateAudioForLipSync();
      };

      utterance.onend = () => {
        this.currentAudio.set(null);
        this.addLogEntry('Audio instruction completed');
      };

      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event);
        this.addLogEntry('Audio playback error occurred');
      };

      speechSynthesis.speak(utterance);
    }
  }

  private simulateAudioForLipSync() {
    if (this.audioContext && this.audioAnalyser) {
      try {
        if (this.audioContext.state === 'suspended') {
          this.audioContext.resume();
        }

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioAnalyser);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime);
        oscillator.type = 'sawtooth';
        
        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.1, this.audioContext.currentTime + 0.1);
        gainNode.gain.setTargetAtTime(0.05, this.audioContext.currentTime + 0.5, 1);
        gainNode.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + 3.5);
        
        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + 4);
        
      } catch (error) {
        console.error('Audio context error:', error);
      }
    }
  }

  public stopAudio() {
    if (this.currentAudio()) {
      this.currentAudio()!.pause();
      this.currentAudio.set(null);
    }
    
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
    }
    
    this.addLogEntry('Audio playback stopped');
  }

  public resetAvatar() {
    if (this.avatar) {
      this.avatar.position.set(0, -0.5, 0);
      this.avatar.rotation.set(0, 0, 0);
      this.avatar.scale.set(1, 1, 1);
      
      if (this.lipSyncTargets.mouth) {
        this.lipSyncTargets.mouth.scale.set(1, 1, 1);
        if (this.lipSyncTargets.lowerLip) {
          this.lipSyncTargets.lowerLip.position.y = -0.015;
          this.lipSyncTargets.lowerLip.scale.set(1, 1, 1);
        }
      }
    }
    this.addLogEntry('Avatar reset to default position');
  }

  private addLogEntry(action: string) {
    const currentLog = this.activityLog();
    const newEntry: LogEntry = {
      timestamp: new Date(),
      action: action
    };
    this.activityLog.set([newEntry, ...currentLog].slice(0, 12));
  }

  public trackByIndex(index: number, item: LogEntry): number {
    return index;
  }
}
