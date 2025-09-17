# Aircraft Crew 3D - Lip Sync Animation Platform

This project is an Angular-based 3D lip sync animation platform for aircraft crew software that:
- Takes 1-2 word voice input through speech recognition
- Plays pre-defined audio instructions based on voice commands (e.g., "turbulence")
- Features a 3D crew avatar with real-time lip synchronization
- Uses Three.js for 3D rendering and animation
- Targets aircraft crew training and operational scenarios

## Key Technologies:
- Angular framework with signals
- Three.js (via CDN)
- Web Speech API for speech recognition
- Web Audio API for audio analysis and lip sync
- 3D avatar animation

## Voice Commands:
- "turbulence" - Turbulence warning instructions
- "seatbelt" - Seatbelt sign activation
- "landing" - Prepare for landing instructions  
- "safety" - Safety demonstration announcement

## Development Guidelines:
- Use TypeScript for type safety
- Implement modular components for audio, speech, and 3D rendering
- Follow Angular best practices for component architecture
- Use CDN links for Three.js dependencies
- Ensure responsive design for various screen sizes
- Optimize for performance in crew environments

## Running the Application:
```bash
npm install
ng serve
```
Navigate to http://localhost:4200

## Browser Requirements:
- Chrome/Edge for speech recognition
- Modern browser with WebGL support
- Microphone access permissions required
