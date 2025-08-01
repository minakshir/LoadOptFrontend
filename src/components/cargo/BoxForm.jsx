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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Trash, Upload, RotateCw, Package, Layers } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useDropzone } from 'react-dropzone';
import { Switch } from "@/components/ui/switch";

// Standard pallet types with dimensions in mm
const PALLET_TYPES = {
  euro: { name: 'Euro Pallet (EUR 1)', length: 1.2, width: 0.8, height: 0.144 },
  iso: { name: 'ISO Standard Pallet', length: 1.2, width: 1.0, height: 0.144 },
  gma: { name: 'North American (GMA)', length: 1.219, width: 1.016, height: 0.144 },
  half: { name: 'Half Pallet', length: 0.8, width: 0.6, height: 0.144 },
  quarter: { name: 'Quarter Pallet', length: 0.6, width: 0.4, height: 0.144 },
  industrial: { name: 'Industrial Pallet', length: 1.2, width: 1.2, height: 0.144 }
};

export const BoxForm = ({ boxes, setBoxes, hasPrioritizedBoxes }) => {
  const { toast } = useToast();
  const [editingBoxId, setEditingBoxId] = useState(null);
  const [itemType, setItemType] = useState('box'); // 'box' or 'pallet'
  const [selectedPalletType, setSelectedPalletType] = useState('euro');
  const [newBox, setNewBox] = useState({
    type: 'box',
    length: '',
    width: '',
    height: '',
    weight: '',
    fragility: 'normal',
    canRotate: true,
    quantity: 1,
    pallet_type: null,
  });

  // Get the next available ID using the new sequential format
  const getNextId = () => {
    const existingIds = boxes.map(box => {
      const idNum = parseInt(box.id.replace(/^item-/, ''));
      return isNaN(idNum) ? 0 : idNum;
    });
    const maxId = Math.max(0, ...existingIds);
    return maxId + 1; // Return just the number
  };

  // Handle item type change (box/pallet)
  const handleItemTypeChange = (type) => {
    setItemType(type);
    setNewBox({
      ...newBox,
      type: type,
      length: '',
      width: '',
      height: '',
      weight: type === 'pallet' ? '50' : '', // Default pallet weight
      pallet_type: type === 'pallet' ? selectedPalletType : null,
      canRotate: type === 'pallet' ? false : true, // Pallets typically don't rotate
    });

    // Auto-populate dimensions if pallet type is selected
    if (type === 'pallet') {
      handlePalletTypeChange(selectedPalletType);
    }
  };

  // Handle pallet type selection
  const handlePalletTypeChange = (palletType) => {
    setSelectedPalletType(palletType);
    const pallet = PALLET_TYPES[palletType];
    if (pallet) {
      setNewBox({
        ...newBox,
        type: 'pallet',
        pallet_type: palletType,
        length: pallet.length.toString(),
        width: pallet.width.toString(),
        height: pallet.height.toString(),
        weight: newBox.weight || '50', // Keep existing weight or default
        canRotate: false, // Pallets don't rotate
      });
    }
  };

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewBox({
      ...newBox,
      [name]: value,
    });
  };

  // Handle fragility select
  const handleFragilityChange = (value) => {
    setNewBox({
      ...newBox,
      fragility: value,
    });
  };

  // Handle canRotate toggle
  const handleCanRotateChange = (checked) => {
    setNewBox({
      ...newBox,
      canRotate: checked,
    });
  };

  // Add a new box or pallet
  const addBox = () => {
    // Validate input
    if (!newBox.length || !newBox.width || !newBox.height || !newBox.weight || !newBox.quantity) {
      toast({
        title: "Incomplete fields",
        description: "Please fill all required fields",
        variant: "destructive",
      });
      return;
    }

    const quantity = parseInt(newBox.quantity);
    const nextId = getNextId(); // Get the next ID number

    // Create a single item with quantity field using the new sequential format
    const itemToAdd = {
      ...newBox,
      id: `item-${nextId}`,
      length: parseFloat(newBox.length),
      width: parseFloat(newBox.width),
      height: parseFloat(newBox.height),
      weight: parseFloat(newBox.weight),
      quantity: quantity, // Store the quantity in the item object
      type: newBox.type,
      pallet_type: newBox.type === 'pallet' ? newBox.pallet_type : null,
    };

    setBoxes([...boxes, itemToAdd]);

    // Reset form
    const resetType = itemType;
    setNewBox({
      type: resetType,
      length: '',
      width: '',
      height: '',
      weight: resetType === 'pallet' ? '50' : '',
      fragility: 'normal',
      canRotate: resetType === 'pallet' ? false : true,
      quantity: 1,
      pallet_type: resetType === 'pallet' ? selectedPalletType : null,
    });

    const itemName = newBox.type === 'pallet' ? 'pallet' : 'box';
    const typeInfo = newBox.type === 'pallet' ? ` (${PALLET_TYPES[newBox.pallet_type]?.name})` : '';

    toast({
      title: `${itemName.charAt(0).toUpperCase() + itemName.slice(1)} added`,
      description: `Added ${itemName} with dimensions ${newBox.length} x ${newBox.width} x ${newBox.height}${typeInfo} (Quantity: ${quantity})`,
    });
  };

  // Remove a box
  const removeBox = (id) => {
    // Remove box from state
    const updatedBoxes = boxes.filter(box => box.id !== id);
    setBoxes(updatedBoxes);
    
    // Update localStorage
    if (updatedBoxes.length > 0) {
      localStorage.setItem('prioritizedBoxes', JSON.stringify(updatedBoxes));
    } else {
      // If all boxes have been removed, clear the localStorage entry
      localStorage.removeItem('prioritizedBoxes');
    }
    
    toast({
      title: "Box removed",
      description: "Box has been removed from the list",
    });
  };

  // Update box quantity
  const updateBoxQuantity = (id, newQuantity) => {
    const updatedBoxes = boxes.map(box => 
      box.id === id ? { ...box, quantity: parseInt(newQuantity) || 1 } : box
    );
    setBoxes(updatedBoxes);
    localStorage.setItem('prioritizedBoxes', JSON.stringify(updatedBoxes));
    setEditingBoxId(null);
    
    toast({
      title: "Quantity updated",
      description: `Updated quantity for box ${id}`,
    });
  };
  
  // Start editing a box's quantity
  const startEditing = (id) => {
    setEditingBoxId(id);
  };
  
  // Cancel editing
  const cancelEditing = () => {
    setEditingBoxId(null);
  };

  // Handle JSON file upload
  const onDrop = (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsedData = JSON.parse(reader.result);
          if (Array.isArray(parsedData)) {
            // Add sequential IDs if not present using the new format
            const boxesWithIds = parsedData.map((box, index) => ({
              ...box,
              id: box.id || `item-${getNextId()}`,
              fragility: box.fragility || 'normal',
              canRotate: typeof box.canRotate === 'boolean' ? box.canRotate : true,
            }));
            
            setBoxes([...boxes, ...boxesWithIds]);
            toast({
              title: "Boxes imported",
              description: `Imported ${parsedData.length} boxes from file`,
            });
          } else {
            throw new Error("Invalid JSON format. Expected an array of boxes.");
          }
        } catch (error) {
          toast({
            title: "Import error",
            description: error.message,
            variant: "destructive",
          });
        }
      };
      reader.readAsText(file);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/json': ['.json']
    },
    multiple: false
  });

  return (
    <div className="space-y-4">
      {/* Item Type Selection */}
      <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg border">
        <Label className="font-semibold text-gray-700">Item Type:</Label>
        <div className="flex space-x-4">
          <button
            type="button"
            onClick={() => handleItemTypeChange('box')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md border transition-colors ${
              itemType === 'box'
                ? 'bg-mahindra-red text-white border-mahindra-red'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Box</span>
          </button>
          <button
            type="button"
            onClick={() => handleItemTypeChange('pallet')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md border transition-colors ${
              itemType === 'pallet'
                ? 'bg-mahindra-red text-white border-mahindra-red'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Pallet</span>
          </button>
        </div>
      </div>

      {/* Pallet Type Selection (only shown when pallet is selected) */}
      {itemType === 'pallet' && (
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <Label htmlFor="palletType" className="font-semibold text-blue-800 mb-2 block">
            Select Pallet Type:
          </Label>
          <Select
            value={selectedPalletType}
            onValueChange={handlePalletTypeChange}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose a pallet type" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PALLET_TYPES).map(([key, pallet]) => (
                <SelectItem key={key} value={key}>
                  {pallet.name} ({pallet.length}m × {pallet.width}m × {pallet.height}m)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div>
          <Label htmlFor="length">
            Length (m) {itemType === 'pallet' && <span className="text-blue-600 text-xs">(auto-filled)</span>}
          </Label>
          <Input
            id="length"
            name="length"
            placeholder="1"
            type="number"
            min="0.1"
            step="0.1"
            value={newBox.length}
            onChange={handleInputChange}
            disabled={itemType === 'pallet'}
            className={itemType === 'pallet' ? 'bg-blue-50 border-blue-200' : ''}
          />
        </div>
        <div>
          <Label htmlFor="width">
            Width (m) {itemType === 'pallet' && <span className="text-blue-600 text-xs">(auto-filled)</span>}
          </Label>
          <Input
            id="width"
            name="width"
            placeholder="1"
            type="number"
            min="0.1"
            step="0.1"
            value={newBox.width}
            onChange={handleInputChange}
            disabled={itemType === 'pallet'}
            className={itemType === 'pallet' ? 'bg-blue-50 border-blue-200' : ''}
          />
        </div>
        <div>
          <Label htmlFor="height">
            Height (m) {itemType === 'pallet' && <span className="text-blue-600 text-xs">(auto-filled)</span>}
          </Label>
          <Input
            id="height"
            name="height"
            placeholder="1"
            type="number"
            min="0.1"
            step="0.1"
            value={newBox.height}
            onChange={handleInputChange}
            disabled={itemType === 'pallet'}
            className={itemType === 'pallet' ? 'bg-blue-50 border-blue-200' : ''}
          />
        </div>
        <div>
          <Label htmlFor="weight">Weight (kg)</Label>
          <Input
            id="weight"
            name="weight"
            placeholder="10"
            type="number"
            min="1"
            step="1"
            value={newBox.weight}
            onChange={handleInputChange}
          />
        </div>
        <div>
          <Label htmlFor="fragility">Fragility</Label>
          <Select
            value={newBox.fragility}
            onValueChange={handleFragilityChange}
          >
            <SelectTrigger>
              <SelectValue placeholder="Normal" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fragile">Fragile</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
            
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center space-x-2 mb-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
        {/* <Switch 
          id="canRotate" 
          checked={newBox.canRotate}
          onCheckedChange={handleCanRotateChange}
        />
        <Label htmlFor="canRotate" className="cursor-pointer flex items-center gap-1.5 dark:text-white">
          <RotateCw className="h-4 w-4 dark:text-mahindra-red" />
          Allow box rotation
        </Label> */}
          </div>
          
          <div className="flex items-center space-x-2">
            <Label htmlFor="quantity">Quantity:</Label>
            <Input
              id="quantity"
              name="quantity"
              type="number"
              min="1"
              step="1"
              value={newBox.quantity}
              onChange={handleInputChange}
              className="w-20"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <Button onClick={addBox} className="gap-2">
          <Plus size={16} /> Add {itemType === 'pallet' ? 'Pallet' : 'Box'}
        </Button>
        <div {...getRootProps()} className="cursor-pointer">
          <input {...getInputProps()} />
          <Button variant="outline" className="gap-2">
            <Upload size={16} />
            {isDragActive ? "Drop JSON here" : "Import JSON"}
          </Button>
        </div>
      </div>

      {boxes.length > 0 ? (
        <div className="border rounded-md overflow-hidden max-h-[400px] overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Type</TableHead>
                {hasPrioritizedBoxes && <TableHead>Destination</TableHead>}
                {hasPrioritizedBoxes && <TableHead>Priority</TableHead>}
                <TableHead>Length</TableHead>
                <TableHead>Width</TableHead>
                <TableHead>Height</TableHead>
                <TableHead>Weight</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Fragility</TableHead>
                {/* <TableHead>Can Rotate</TableHead> */}
                <TableHead className="w-[50px]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {boxes.map((box) => (
                <TableRow key={box.id}>
                  <TableCell className="font-medium">{box.id}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      {box.type === 'pallet' ? (
                        <>
                          <Layers className="h-4 w-4 text-blue-600" />
                          <div className="flex flex-col">
                            <span className="font-medium text-blue-600">Pallet</span>
                            {box.pallet_type && (
                              <span className="text-xs text-gray-500">
                                {PALLET_TYPES[box.pallet_type]?.name || box.pallet_type}
                              </span>
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          <Package className="h-4 w-4 text-gray-600" />
                          <span className="font-medium">Box</span>
                        </>
                      )}
                    </div>
                  </TableCell>
                  {hasPrioritizedBoxes && (
                    <TableCell className="font-medium text-blue-600">
                      {box.destination || 'N/A'}
                    </TableCell>
                  )}
                  {hasPrioritizedBoxes && (
                    <TableCell className="font-medium">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        box.priority === 1
                          ? 'bg-green-100 text-green-800'
                          : box.priority <= 3
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                      }`}>
                        #{box.priority || 'N/A'}
                        {box.priority === 1 && ' (Gate)'}
                      </span>
                    </TableCell>
                  )}
                  <TableCell>{box.length}m</TableCell>
                  <TableCell>{box.width}m</TableCell>
                  <TableCell>{box.height}m</TableCell>
                  <TableCell>{box.weight}kg</TableCell>
                  <TableCell className="font-medium text-center">
                    {editingBoxId === box.id ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          defaultValue={box.quantity || 1}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              updateBoxQuantity(box.id, e.target.value);
                            } else if (e.key === 'Escape') {
                              cancelEditing();
                            }
                          }}
                          onBlur={(e) => updateBoxQuantity(box.id, e.target.value)}
                          className="w-20 h-8"
                          autoFocus
                        />
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        <span>{box.quantity || 1}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-primary"
                          onClick={() => startEditing(box.id)}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                            <path d="m15 5 4 4" />
                          </svg>
                        </Button>
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className={`inline-block w-3 h-3 rounded-full mr-2 ${
                      box.fragility === 'fragile' 
                        ? 'bg-cargo-fragile' 
                        : box.fragility === 'sturdy' 
                          ? 'bg-cargo-heavy' 
                          : 'bg-cargo-normal'
                    }`}></span>
                    {box.fragility}
                  </TableCell>
                  {/* <TableCell>
                    {box.canRotate !== false ? (
                      <span className="text-green-600 flex items-center gap-1">
                        <RotateCw className="h-3.5 w-3.5" /> Yes
                      </span>
                    ) : (
                      <span className="text-red-600">No</span>
                    )}
                  </TableCell> */}
                  <TableCell>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => removeBox(box.id)}
                    >
                      <Trash className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="w-full px-3 py-2 rounded border border-gray-300  bg-mahindra-lightGray text-mahindra-darkGray dark:bg-mahindra-mediumGray dark:text-mahindra-white   focus:outline-none focus:ring-1 focus:ring-mahindra-red">No items added yet</div>
      )}
    </div>
  );
};

export default BoxForm;
