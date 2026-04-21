export interface DrawingExtraction {
  drawing_type: string;
  components: ComponentDetail[];
  materials: MaterialInfo[];
  notes: string[];
  confidence: number;
}

export interface ComponentDetail {
  name: string;
  type: 'beam' | 'column' | 'slab' | 'footing' | 'staircase' | 'wall' | 'other';
  profile?: string;
  dimensions: {
    length?: number;
    width?: number;
    height?: number;
    depth?: number;
    diameter?: number;
    unit: 'mm' | 'm' | 'ft' | 'inch';
  };
  quantity: number;
  material: string;
  grade?: string;
}

export interface MaterialInfo {
  name: string;
  grade: string;
  specification: string;
}

export interface CalculationResult {
  component: string;
  type: string;
  profile?: string;
  quantity: number;
  length_m: number;
  weight_per_m?: number;
  total_weight_kg?: number;
  volume_m3?: number;
  surface_area_m2?: number;
}

export interface ProcessingJob {
  id: string;
  status: 'received' | 'downloading' | 'uploading_s3' | 'extracting' | 'validating' | 'calculating' | 'generating_pdf' | 'sending_reply' | 'completed' | 'failed';
  phoneNumber: string;
  imageUrl?: string;
  s3ImageKey?: string;
  extraction?: DrawingExtraction;
  calculations?: CalculationResult[];
  pdfUrl?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PipelineEvent {
  jobId: string;
  status: ProcessingJob['status'];
  message: string;
  data?: unknown;
  timestamp: string;
}
