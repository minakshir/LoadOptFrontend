import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useToast } from "@/components/ui/use-toast";

const commonContainerSizes = [
  { name: "4018 - 30 MT", type: "4018", dimensions: { length: 11.89, width: 2.13, height: 2.13, maxWeight: 27210, maxStackingHeight: 5 } },
  { name: "Bulker - 25 MT", type: "Bulker", dimensions: { length: 6.4, width: 2.13, height: 2.13, maxWeight: 22675, maxStackingHeight: 5 } },
  { name: "Multi Axle Full Body - 21 MT 24-25 FT", type: "Multi Axle Full Body", dimensions: { length: 7.32, width: 2.13, height: 2.13, maxWeight: 19047, maxStackingHeight: 5} },
  { name: "Trailer Container Open Top - 16 MT 20 FT", type: "Trailer Container Open Top", dimensions: { length: 5.79, width: 2.13, height: 2.13, maxWeight: 14512, maxStackingHeight: 5 } },
  { name: "4.5MT_20FT Reefer Van", type: "RFP", dimensions: { length: 5.73, width: 2.28, height: 2.25, maxWeight: 4000, maxStackingHeight: 5 } },
  { name: "Bolero/Maxx Full Body - 1.5 MT 10 FT", type: "Bolero/Maxx Full Body", dimensions: { length: 2.74, width: 2.13, height: 2.13, maxWeight: 1360.5, maxStackingHeight: 5 } },
];

export const ContainerSettings = ({ container, setContainer }) => {
  const { toast } = useToast();
  const [loadingOption, setLoadingOption] = useState(container.loadingOption || 'lifo');
  
  // Handle custom container input
  const handleContainerChange = (e) => {
    const { name, value } = e.target;
    setContainer({
      ...container,
      [name]: parseFloat(value),
    });
  };

  // Apply a preset container size
  const applyPresetSize = (preset) => {
    setContainer({
      ...container,
      ...preset.dimensions,
      containerType: preset.type,
    });
    toast({
      title: "Container size updated",
      description: `Set to ${preset.name} (${preset.dimensions.length}m x ${preset.dimensions.width}m x ${preset.dimensions.height}m)`,
    });
  };

  // Handle loading option change
  const handleLoadingOptionChange = (value) => {
    setContainer({
      ...container,
      loadingOption: value,
    });
  };

  return (
    <div className="space-y-4">
      {/* Container Type */}
      <div>
        <Label htmlFor="containerType">Container Type</Label>
        <Input
          id="containerType"
          name="containerType"
          type="text"
          placeholder="Enter container type (e.g., Standard, 4018, Bulker)"
          value={container.containerType || ''}
          onChange={(e) => setContainer({ ...container, containerType: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="length">Container Length (m)</Label>
          <Input
            id="length"
            name="length"
            type="number"
            min="1"
            step="0.1"
            value={container.length}
            onChange={handleContainerChange}
          />
        </div>
        <div>
          <Label htmlFor="width">Container Width (m)</Label>
          <Input
            id="width"
            name="width"
            type="number"
            min="1"
            step="0.1"
            value={container.width}
            onChange={handleContainerChange}
          />
        </div>
        <div>
          <Label htmlFor="height">Container Height (m)</Label>
          <Input
            id="height"
            name="height"
            type="number"
            min="1"
            step="0.1"
            value={container.height}
            onChange={handleContainerChange}
          />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="maxWeight">Maximum Weight (kg)</Label>
          <Input
            id="maxWeight"
            name="maxWeight"
            type="number"
            min="1"
            step="100"
            value={container.maxWeight || 0}
            onChange={handleContainerChange}
          />
        </div>
        <div>
          <Label htmlFor="maxStackingHeight">Max Stacking Height</Label>
          <Input
            id="maxStackingHeight"
            name="maxStackingHeight"
            type="number"
            min="1"
            max="10"
            value={container.maxStackingHeight || 4}
            onChange={handleContainerChange}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="loadingOption">Loading Preference</Label>
        <Select
          value={loadingOption}
          onValueChange={handleLoadingOptionChange}
        >
          <SelectTrigger>
            <SelectValue placeholder="LIFO (Last In, First Out)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="lifo">LIFO (Last In, First Out)</SelectItem>
            <SelectItem value="fifo">FIFO (First In, First Out)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Accordion type="single" collapsible className="mt-4">
        <AccordionItem value="presets" className="border-mahindra-mediumGray/30 dark:border-mahindra-darkGray/60">
          <AccordionTrigger className="py-3 text-mahindra-darkGray dark:text-white hover:text-mahindra-red dark:hover:text-mahindra-red">Container Presets</AccordionTrigger>
          <AccordionContent className="pb-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {commonContainerSizes.map((preset, index) => (
                <Button
                  key={index}
                  variant="outline"
                  onClick={() => applyPresetSize(preset)}
                  className="justify-start overflow-hidden dark:bg-mahindra-darkGray/80 dark:border-mahindra-darkGray/60 dark:text-white dark:hover:bg-mahindra-red/10 dark:hover:border-mahindra-red/30 transition-colors"
                >
                  <div className="truncate">
                    <span className="font-medium">{preset.name}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {preset.dimensions.length}m × {preset.dimensions.width}m × {preset.dimensions.height}m
                      {preset.dimensions.maxWeight && ` (${preset.dimensions.maxWeight}kg)`}
                    </span>
                  </div>
                </Button>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default ContainerSettings;
