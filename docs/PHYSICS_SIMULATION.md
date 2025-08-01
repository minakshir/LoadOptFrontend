# Physics Simulation Enhancement

## Overview

The `BoxVisualization` component has been upgraded with advanced physics simulation capabilities to validate cargo stability under real-world truck dynamics. This module simulates scenarios such as emergency braking, sharp turning, and rough road conditions to test the robustness of box placements after optimization.

## Features

### 1. Physics Engine Integration

* **Engine**: `cannon-es` with React Three Fiber
* **Performance**: Real-time 60 FPS simulation
* **Collision Handling**: Accurate box-to-box and box-to-container interactions
* **Material Modeling**: Configurable friction, restitution, and damping for realistic behavior

### 2. Dynamic Box Physics

* **Mass-Aware Simulation**: Each box's weight is used to compute realistic force impacts
* **Precise Geometries**: Box shapes and sizes are mapped to physical collision bodies
* **Realistic Motion**: Linear and angular damping reduce excessive jittering
* **Preserved Visuals**: Boxes retain their design, color coding, and identifiers

### 3. Truck Movement Simulation

* **Jerk Intensity Levels**: Mild, Moderate, and Severe
* **Directional Forces**: Apply impulses in forward, backward, left, or right directions
* **Emergency Conditions**: Simulate sudden acceleration, hard braking, and cornering
* **Advanced Movement Patterns**: Includes city driving, rough road, sharp turn, etc.

### 4. Stability Metrics and Analysis

* **Live Position Tracking**: Monitors displacement from original positions
* **Fall Detection**: Flags boxes that fall significantly (height drop > 1m)
* **Stability Scoring**: Computes a score representing how stable the cargo remained
* **Detailed Reporting**: Movement logs and instability highlights

### 5. Visual Feedback

* **Highlighting**: Unstable or fallen boxes are marked red; fragile boxes keep golden borders
* **Simulation Indicators**: Shows active phase, intensity, and direction
* **Physics Badge**: Indicates when physics simulation is in progress

## Usage Instructions

### Enabling Physics Mode

1. Toggle the "Physics Simulation" switch
2. The physics world and box bodies are initialized automatically
3. You can freely toggle between physics and static mode without data loss

### Running a Simulation

1. Select jerk **intensity**: Mild / Moderate / Severe
2. Choose jerk **direction**: Forward / Backward / Left / Right
3. Click "Apply Jerk" to start the simulation
4. Observe real-time metrics and visual feedback

### Understanding the Results

* **Stability Score**:

  * > 80%: Good
  * 60-80%: Fair
  * <60%: Poor
* **Stable Boxes**: Moved < 0.5 meters
* **Moved Boxes**: Moved > 0.5 meters but didn’t fall
* **Fallen Boxes**: Y-axis drop > 1 meter

## Architecture Overview

```
BoxVisualization (Main)
├── usePhysicsSimulation (Custom Hook)
│   ├── Physics World Setup
│   ├── Box Body Creation
│   └── Simulation Control & Stepping
├── PhysicsBox (3D Box Component)
│   ├── Dynamic or Static Modes
│   └── Visual State Feedback
├── PhysicsControls (Sidebar/UI Panel)
│   ├── Start/Stop Controls
│   ├── Pattern Selection
│   └── Real-Time Metrics
└── physicsUtils (Physics Helpers)
    ├── World Configuration
    ├── Movement Patterns
    └── Stability Calculations
```

## Configuration Parameters

### Physics World Settings

```js
gravity: [0, -9.82, 0]
broadphase: 'SAPBroadphase'
solver: { iterations: 15, tolerance: 1e-5 }
```

### Material Properties

```js
friction: 0.8
restitution: 0.05
damping: { linear: 0.4, angular: 0.6 }
```

### Jerk Intensities

```js
mild: { force: 1.5, duration: 2.0 }
moderate: { force: 3.0, duration: 1.5 }
severe: { force: 5.0, duration: 1.0 }
```

### Stability Thresholds

```js
movementThreshold: 0.5   // meters
fallThreshold: 1.0       // meters
settlementVelocity: 0.05 // m/s
```

## Troubleshooting & Debugging

| Problem                   | Cause                                   | Solution                                  |
| ------------------------- | --------------------------------------- | ----------------------------------------- |
| Physics not starting      | Boxes not placed or physics not enabled | Ensure boxes are added and toggle is on   |
| Boxes behaving oddly      | Incorrect mass or material setup        | Verify box weight and type                |
| Simulation doesn’t settle | Forces too strong or low damping        | Tune damping/force values                 |
| Poor performance          | Too many boxes                          | Reduce box count or use simplified models |

## Future Enhancements

### Functional Improvements

* Inclined plane simulation
* Weather-based dynamics (rain, icy roads)
* Box rotation and tumbling behavior
* Exportable simulation reports (PDF/CSV)

### Performance Optimizations

* Offloading physics to Web Workers
* Adaptive time stepping based on load
* Using Level of Detail (LOD) for distant boxes
* Dynamic precision adjustment

## Dependencies

* `cannon-es`: Physics engine
* `@react-three/fiber`: 3D rendering
* `@react-three/cannon`: Physics bridge for React
* `@react-three/drei`: UI and helpers for Three.js
