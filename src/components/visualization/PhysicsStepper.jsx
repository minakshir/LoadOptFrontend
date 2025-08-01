import { useFrame } from '@react-three/fiber'

/**
 * PhysicsStepper component that handles physics world stepping within the Canvas context
 * This component must be placed inside the Canvas to use useFrame hook
 */
export const PhysicsStepper = ({ stepPhysics, isEnabled = false }) => {
  useFrame((state, delta) => {
    if (isEnabled && stepPhysics) {
      stepPhysics(delta)
    }
  })

  // This component doesn't render anything visible
  return null
}

export default PhysicsStepper
