"use client";

import { Document, pdfjs, Page as PDFPage } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";
import { LoadingSpinner } from "./LoadingSpinner";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface ResumePdfProps {
  width: number;
  onLoadSuccess: () => void;
}

export const ResumePdf = ({ width, onLoadSuccess }: ResumePdfProps) => (
  <Document suspense={false} file="/ed-urban-resume.pdf" loading={<LoadingSpinner />}>
    <PDFPage
      suspense={false}
      onLoadSuccess={onLoadSuccess}
      pageNumber={1}
      renderAnnotationLayer={false}
      renderTextLayer={false}
      width={width}
      height={width}
    />
  </Document>
);
