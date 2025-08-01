import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface AnimatedTabsContentProps {
  value: string;
  activeValue: string;
  className?: string;
  children: React.ReactNode;
}

// Simple component that only animates the tab content without any extra wrappers
const AnimatedTabsContent = React.forwardRef<HTMLDivElement, AnimatedTabsContentProps>(
  ({ value, activeValue, children, className }, ref) => {
    // Determine animation direction based on tab order
    const tabValues = ["boxes", "container", "trucks"];
    const currentIndex = tabValues.indexOf(activeValue);
    const targetIndex = tabValues.indexOf(value);
    const direction = currentIndex < targetIndex ? 1 : -1;

    return (
      <TabsContent 
        value={value} 
        ref={ref}
        className={cn(className)}
        asChild
      >
        <motion.div
          initial={{ opacity: 0, x: 10 * direction }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 * direction }}
          transition={{ duration: 0.15 }}
        >
          {children}
        </motion.div>
      </TabsContent>
    );
  }
);

AnimatedTabsContent.displayName = "AnimatedTabsContent";

export { AnimatedTabsContent };
export { Tabs, TabsList, TabsTrigger };
