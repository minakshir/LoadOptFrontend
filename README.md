# Cargo Load Optimization - Frontend

A modern web application for optimizing cargo loading and route planning using React and TypeScript.

## Table of Contents
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)
- [Styling](#styling)
- [State Management](#state-management)
- [API Integration](#api-integration)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

## Features

- **Route Planning**: Plan and optimize delivery routes
- **Box Management**: Add, edit, and remove boxes with detailed properties
- **Priority Optimization**: Automatic prioritization based on delivery sequence
- **Responsive Design**: Works on desktop and tablet devices
- **Dark/Light Mode**: Built-in theme support
- **Real-time Validation**: Form validation for box properties
- **3D Visualization**: Interactive 3D view of loaded cargo

## Tech Stack

- **Framework**: React 18 with TypeScript
- **UI Library**: Shadcn UI (Radix UI + Tailwind CSS)
- **State Management**: React Context API + useReducer
- **Routing**: React Router v6
- **Form Handling**: React Hook Form + Zod
- **3D Visualization**: Three.js + @react-three/fiber
- **Icons**: Lucide React
- **Build Tool**: Vite
- **Linting/Formatting**: ESLint + Prettier

## Prerequisites

- Node.js (v18+)
- npm (v9+) or yarn (v1.22+)
- Backend API (see [Backend README](../load-opt-backend/README.md))

## Getting Started

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd load-opt-frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   # or
   yarn install
   ```

3. Set up environment variables (see [Environment Variables](#environment-variables))

4. Start the development server:
   ```bash
   npm run dev
   # or
   yarn dev
   ```

5. Open [http://localhost:5173](http://localhost:5173) in your browser

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm test` - Run tests

## Project Structure

```
src/
├── assets/            # Static assets
├── components/         # Reusable UI components
│   ├── ui/            # Shadcn UI components
│   ├── cargo/         # Cargo-specific components
│   └── layout/        # Layout components
├── contexts/          # React contexts
├── hooks/             # Custom React hooks
├── lib/               # Utility functions and API client
├── pages/             # Page components
│   ├── HomePage.tsx
│   ├── RoutePlanner.tsx
│   └── ...
├── App.tsx           # Main application component
└── main.tsx          # Application entry point
```

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_MAPBOX_ACCESS_TOKEN=your_mapbox_token
VITE_APP_NAME="Cargo Load Optimizer"
```

## Styling

- **CSS Framework**: Tailwind CSS
- **Design System**: Shadcn UI
- **Icons**: Lucide React
- **Animations**: Framer Motion

## State Management

The application uses React Context API with useReducer for global state management. Key state includes:

- Box list and properties
- Optimization settings
- UI theme and preferences
- Route planning data

## API Integration

The frontend communicates with the backend REST API for:

- Route planning and optimization
- Distance calculations
- Priority assignments
- 3D visualization data

## Deployment

### Production Build

```bash
npm run build
```

### Vercel (Recommended)

1. Install Vercel CLI:
   ```bash
   npm install -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

### Netlify

1. Install Netlify CLI:
   ```bash
   npm install -g netlify-cli
   ```

2. Deploy:
   ```bash
   netlify deploy
   ```

## Handling Oversized Boxes

The system automatically handles boxes that are larger than the container:

1. **Filtering**: Boxes that are too large are filtered out during optimization
2. **No Error**: The system continues with boxes that can fit
3. **Partial Optimization**: Optimizes placement of all fittable boxes
4. **Truck Prediction**: Evaluates each truck with only the boxes that can fit

## Box Properties

Each box can have the following properties:

- **Dimensions**: Length, width, and height (in cm)
- **Weight**: Weight in kg
- **Fragility**: Normal, fragile, or sturdy
- **Rotation**: Whether the box can be rotated during packing
- **Quantity**: Number of identical boxes to add
- **Destination**: Delivery location for route planning

## Troubleshooting

### Common Issues

1. **API Connection Errors**
   - Verify the backend server is running
   - Check `VITE_API_BASE_URL` in your environment variables

2. **3D Rendering Issues**
   - Ensure WebGL is enabled in your browser
   - Check browser console for WebGL errors

3. **Performance Problems**
   - Limit the number of boxes for complex scenarios
   - Use the quantity field for identical boxes instead of adding them individually

### Getting Help

For additional help, please open an issue in the repository or contact the development team.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
