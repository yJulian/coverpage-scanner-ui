export const isReady = () => {
  return typeof window.cv !== 'undefined' && typeof window.cv.Mat !== 'undefined';
};

export const detectDocumentCorners = (imageElement, width, height) => {
  if (!isReady()) return getDefaultPoints(width, height);
  
  const src = window.cv.imread(imageElement);
  
  const gray = new window.cv.Mat();
  window.cv.cvtColor(src, gray, window.cv.COLOR_RGBA2GRAY, 0);
  
  const blur = new window.cv.Mat();
  window.cv.GaussianBlur(gray, blur, new window.cv.Size(5, 5), 0, 0, window.cv.BORDER_DEFAULT);
  
  const edges = new window.cv.Mat();
  window.cv.Canny(blur, edges, 75, 200, 3, false);
  
  const contours = new window.cv.MatVector();
  const hierarchy = new window.cv.Mat();
  window.cv.findContours(edges, contours, hierarchy, window.cv.RETR_LIST, window.cv.CHAIN_APPROX_SIMPLE);
  
  let maxArea = 0;
  let maxContour = null;
  
  for (let i = 0; i < contours.size(); ++i) {
    const cnt = contours.get(i);
    const peri = window.cv.arcLength(cnt, true);
    const approx = new window.cv.Mat();
    window.cv.approxPolyDP(cnt, approx, 0.02 * peri, true);
    
    if (approx.rows === 4) {
      const area = window.cv.contourArea(approx);
      if (area > maxArea) {
        maxArea = area;
        if (maxContour) maxContour.delete();
        maxContour = approx.clone();
      }
    }
    approx.delete();
  }
  
  let points = null;
  const W = width || src.cols;
  const H = height || src.rows;
  
  if (maxContour && maxArea > (W * H * 0.1)) {
    points = [];
    const data32S = maxContour.data32S;
    for (let i = 0; i < 4; i++) {
      points.push({ x: data32S[i * 2], y: data32S[i * 2 + 1] });
    }
  }
  
  src.delete(); gray.delete(); blur.delete(); edges.delete();
  contours.delete(); hierarchy.delete();
  if (maxContour) maxContour.delete();
  
  if (!points) {
    return getDefaultPoints(W, H);
  }
  
  return orderPoints(points);
};

const getDefaultPoints = (W, H) => {
  const marginX = W * 0.15;
  const marginY = H * 0.15;
  return [
    { x: marginX, y: marginY },
    { x: W - marginX, y: marginY },
    { x: W - marginX, y: H - marginY },
    { x: marginX, y: H - marginY }
  ];
};

const orderPoints = (pts) => {
  const sortedByX = [...pts].sort((a, b) => a.x - b.x);
  const leftPts = sortedByX.slice(0, 2);
  const rightPts = sortedByX.slice(2, 4);
  
  leftPts.sort((a, b) => a.y - b.y);
  rightPts.sort((a, b) => a.y - b.y);
  
  const [tl, bl] = leftPts;
  const [tr, br] = rightPts;
  
  return [tl, tr, br, bl];
};

export const applyPerspectiveTransform = (imageElement, points, containerWidth, containerHeight, isCanvas = false) => {
  if (!isReady()) return null;
  
  const src = window.cv.imread(imageElement);
  
  // Optional: calculate the width/height of the new image based on the corners
  // for a more accurate aspect ratio, but we can just use an A4 ratio (1:1.414).
  const widthA = Math.sqrt(Math.pow(points[2].x - points[3].x, 2) + Math.pow(points[2].y - points[3].y, 2));
  const widthB = Math.sqrt(Math.pow(points[1].x - points[0].x, 2) + Math.pow(points[1].y - points[0].y, 2));
  const maxWidth = Math.max(parseInt(widthA), parseInt(widthB));

  const heightA = Math.sqrt(Math.pow(points[1].x - points[2].x, 2) + Math.pow(points[1].y - points[2].y, 2));
  const heightB = Math.sqrt(Math.pow(points[0].x - points[3].x, 2) + Math.pow(points[0].y - points[3].y, 2));
  const maxHeight = Math.max(parseInt(heightA), parseInt(heightB));

  const targetWidth = maxWidth > 0 ? maxWidth : 800;
  const targetHeight = maxHeight > 0 ? maxHeight : 1131; // Roughly A4 proportions

  const dst = new window.cv.Mat();
  const dsize = new window.cv.Size(targetWidth, targetHeight);
  
  const srcTri = window.cv.matFromArray(4, 1, window.cv.CV_32FC2, [
    points[0].x, points[0].y,
    points[1].x, points[1].y,
    points[2].x, points[2].y,
    points[3].x, points[3].y
  ]);
  
  const dstTri = window.cv.matFromArray(4, 1, window.cv.CV_32FC2, [
    0, 0,
    targetWidth, 0,
    targetWidth, targetHeight,
    0, targetHeight
  ]);
  
  const M = window.cv.getPerspectiveTransform(srcTri, dstTri);
  window.cv.warpPerspective(src, dst, M, dsize, window.cv.INTER_LINEAR, window.cv.BORDER_CONSTANT, new window.cv.Scalar());
  
  const resultCanvas = document.createElement('canvas');
  window.cv.imshow(resultCanvas, dst);
  
  src.delete(); dst.delete(); M.delete(); srcTri.delete(); dstTri.delete();
  
  return resultCanvas.toDataURL('image/jpeg', 0.9);
};
