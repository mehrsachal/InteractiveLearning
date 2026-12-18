// Icons used by lessons. Only these are bundled; a lesson naming any other
// icon falls back to Layers (npm run check warns about it).
import {
  Activity, BarChart3, Binary, Blend, Boxes, Calculator, Camera, ChartColumn, CheckCheck, Circle, ClipboardCheck,
  Combine, Compass, Crosshair, Cylinder, Droplets, Earth, Eye, Filter, Flame, Globe, Grid2x2, Grid3x3, Hexagon,
  Image, Layers, Leaf, LocateFixed, Map, MapPin, Merge, Microscope, Mountain, Navigation, Network, Orbit, Palette,
  PenTool, Plane, Radar, Rainbow, Route, Ruler, Satellite, Scaling, ScanLine, Scissors, Search, Shapes, Shuffle,
  Sigma, Spline, Square, SquareStack, Sun, Table, Target, Telescope, Thermometer, TrendingUp, Waves, Waypoints,
} from 'lucide-react';

export const icons = {
  Activity, BarChart3, Binary, Blend, Boxes, Calculator, Camera, ChartColumn, CheckCheck, Circle, ClipboardCheck,
  Combine, Compass, Crosshair, Cylinder, Droplets, Earth, Eye, Filter, Flame, Globe, Grid2x2, Grid3x3, Hexagon,
  Image, Layers, Leaf, LocateFixed, Map, MapPin, Merge, Microscope, Mountain, Navigation, Network, Orbit, Palette,
  PenTool, Plane, Radar, Rainbow, Route, Ruler, Satellite, Scaling, ScanLine, Scissors, Search, Shapes, Shuffle,
  Sigma, Spline, Square, SquareStack, Sun, Table, Target, Telescope, Thermometer, TrendingUp, Waves, Waypoints,
};

export const iconFor = (name) => icons[name] || Layers;
