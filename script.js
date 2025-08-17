
        document.addEventListener('DOMContentLoaded', function () {
            const imageUpload = document.getElementById('image-upload');
            const targetImage = document.getElementById('target-image');
            const imageWrapper = document.getElementById('image-wrapper');
            const canvasOverlay = document.getElementById('canvas-overlay');
            const overlayCtx = canvasOverlay.getContext('2d');
            const backgroundCanvas = document.getElementById('background-canvas');
            const bgCtx = backgroundCanvas.getContext('2d');
            const startBtn = document.getElementById('start-btn');
            const finishBtn = document.getElementById('finish-btn');
            //const applyBtn = document.getElementById('apply-btn');
            const resetBtn = document.getElementById('reset-btn');
            const downloadBtn = document.getElementById('download-btn');
            const patternOptions = document.querySelectorAll('.pattern-option');
            const areasContainer = document.getElementById('areas-container');

            let isSelecting = false;
            let currentPoints = [];
            let pointElements = [];
            let lineElements = [];
            let originalImageData = null;
            let naturalWidth, naturalHeight;
            let displayWidth, displayHeight;
            let areas = [];
            let selectedPattern = "plochki.png";
            let activeAreaIndex = -1;
            let patternImages = {};

            // Load all pattern images
            function loadPatternImages() {
                const patterns = ['plochki.png', 'livada.png', 'plochki2.png'];
                let loaded = 0;

                patterns.forEach(pattern => {
                    const img = new Image();
                    img.onload = function () {
                        loaded++;
                        patternImages[pattern] = img;
                        if (loaded === patterns.length) {
                            updateBackground();
                        }
                    };
                    img.onerror = function () {
                        console.error("Failed to load pattern:", pattern);
                        loaded++;
                        if (loaded === patterns.length) {
                            updateBackground();
                        }
                    };
                    img.src = pattern;
                });
            }

            // Initialize canvas with proper dimensions
            function initCanvas() {
                naturalWidth = targetImage.naturalWidth;
                naturalHeight = targetImage.naturalHeight;
                displayWidth = targetImage.clientWidth;
                displayHeight = targetImage.clientHeight;

                canvasOverlay.width = naturalWidth;
                canvasOverlay.height = naturalHeight;
                backgroundCanvas.width = naturalWidth;
                backgroundCanvas.height = naturalHeight;

                canvasOverlay.style.width = displayWidth + 'px';
                canvasOverlay.style.height = displayHeight + 'px';
                backgroundCanvas.style.width = displayWidth + 'px';
                backgroundCanvas.style.height = displayHeight + 'px';
            }

            // Convert display coordinates to natural image coordinates
            function displayToNatural(x, y) {
                const scaleX = naturalWidth / displayWidth;
                const scaleY = naturalHeight / displayHeight;
                return {
                    x: x * scaleX,
                    y: y * scaleY
                };
            }

            // Convert natural coordinates to display coordinates
            function naturalToDisplay(x, y) {
                const scaleX = displayWidth / naturalWidth;
                const scaleY = displayHeight / naturalHeight;
                return {
                    x: x * scaleX,
                    y: y * scaleY
                };
            }

            // Get the highest point (minimum Y) in an area
            function getMinY(points) {
                return Math.min(...points.map(p => p.naturalY));
            }

            // Get the lowest point (maximum Y) in an area
            function getMaxY(points) {
                return Math.max(...points.map(p => p.naturalY));
            }

            // Update the background canvas with stretched patterns
            function updateBackground() {
                bgCtx.clearRect(0, 0, backgroundCanvas.width, backgroundCanvas.height);

                areas.forEach(area => {
                    if (patternImages[area.pattern]) {
                        const patternImg = patternImages[area.pattern];
                        const minY = getMinY(area.points);
                        const maxY =naturalHeight;
                        const areaHeight = maxY - minY;

                        bgCtx.save();

                        // Create clipping path
                        bgCtx.beginPath();
                        bgCtx.moveTo(area.points[0].naturalX, area.points[0].naturalY);
                        for (let i = 1; i < area.points.length; i++) {
                            bgCtx.lineTo(area.points[i].naturalX, area.points[i].naturalY);
                        }
                        bgCtx.closePath();
                        bgCtx.clip();

                        // Draw pattern stretched to full width
                        bgCtx.drawImage(
                            patternImg,
                            0, 0, patternImg.width, patternImg.height,
                            0, minY, naturalWidth, areaHeight
                        );

                        bgCtx.restore();
                    }
                });
            }

            // Apply transparency to selected areas
            function applyChanges() {
                if (!originalImageData || areas.length === 0) return;

                // Clear overlay canvas
                overlayCtx.clearRect(0, 0, canvasOverlay.width, canvasOverlay.height);

                // Create a temporary canvas for the transparency effect
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = naturalWidth;
                tempCanvas.height = naturalHeight;
                const tempCtx = tempCanvas.getContext('2d');

                // Draw the original image
                tempCtx.putImageData(originalImageData, 0, 0);

                // Create transparency in selected areas
                tempCtx.globalCompositeOperation = 'destination-out';
                tempCtx.fillStyle = 'rgba(0, 0, 0, 1)';

                areas.forEach(area => {
                    tempCtx.beginPath();
                    tempCtx.moveTo(area.points[0].naturalX, area.points[0].naturalY);
                    for (let i = 1; i < area.points.length; i++) {
                        tempCtx.lineTo(area.points[i].naturalX, area.points[i].naturalY);
                    }
                    tempCtx.closePath();
                    tempCtx.fill();
                });

                overlayCtx.drawImage(tempCanvas, 0, 0);
                updateBackground();

                targetImage.style.opacity = '0';
                downloadBtn.disabled = false;
            }

            function downloadImage() {
                const downloadCanvas = document.createElement('canvas');
                downloadCanvas.width = naturalWidth;
                downloadCanvas.height = naturalHeight;
                const downloadCtx = downloadCanvas.getContext('2d');

                downloadCtx.putImageData(originalImageData, 0, 0);

                // Then make selected areas transparent
                downloadCtx.globalCompositeOperation = 'destination-out';
                downloadCtx.fillStyle = 'rgba(0, 0, 0, 1)';

                areas.forEach(area => {
                    downloadCtx.beginPath();
                    downloadCtx.moveTo(area.points[0].naturalX, area.points[0].naturalY);
                    for (let i = 1; i < area.points.length; i++) {
                        downloadCtx.lineTo(area.points[i].naturalX, area.points[i].naturalY);
                    }
                    downloadCtx.closePath();
                    downloadCtx.fill();
                });

                downloadCtx.globalCompositeOperation = 'destination-over';
                areas.forEach(area => {
                    if (patternImages[area.pattern]) {
                        const patternImg = patternImages[area.pattern];
                        const minY = getMinY(area.points);
                        const maxY = getMaxY(area.points);
                        const areaHeight = maxY - minY;

                        downloadCtx.save();
                        downloadCtx.beginPath();
                        downloadCtx.moveTo(area.points[0].naturalX, area.points[0].naturalY);
                        for (let i = 1; i < area.points.length; i++) {
                            downloadCtx.lineTo(area.points[i].naturalX, area.points[i].naturalY);
                        }
                        downloadCtx.closePath();
                        downloadCtx.clip();

                        downloadCtx.drawImage(
                            patternImg,
                            0, 0, patternImg.width, patternImg.height,
                            0, minY, naturalWidth, areaHeight
                        );

                        downloadCtx.restore();
                    }
                });

                const dataURL = downloadCanvas.toDataURL('image/png');
                const link = document.createElement('a');
                link.download = 'transparent-selection.png';
                link.href = dataURL;
                link.click();
            }

            function clearCanvas(resetTransparency = false) {
                overlayCtx.clearRect(0, 0, canvasOverlay.width, canvasOverlay.height);
                if (resetTransparency) {
                    targetImage.style.opacity = '1';
                }
            }

            function storeOriginalImage() {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = naturalWidth;
                tempCanvas.height = naturalHeight;
                const tempCtx = tempCanvas.getContext('2d');
                tempCtx.drawImage(targetImage, 0, 0, naturalWidth, naturalHeight);
                originalImageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
            }

            function createLine(point1, point2) {
                const lineElement = document.createElement('div');
                lineElement.className = 'selection-line';

                const dx = point2.displayX - point1.displayX;
                const dy = point2.displayY - point1.displayY;
                const length = Math.sqrt(dx * dx + dy * dy);
                const angle = Math.atan2(dy, dx) * 180 / Math.PI;

                lineElement.style.width = `${length}px`;
                lineElement.style.height = '2px';
                lineElement.style.left = `${point1.displayX}px`;
                lineElement.style.top = `${point1.displayY}px`;
                lineElement.style.transformOrigin = '0 0';
                lineElement.style.transform = `rotate(${angle}deg)`;

                imageWrapper.appendChild(lineElement);
                lineElements.push(lineElement);
            }

            function updateAreasList() {
                areasContainer.innerHTML = '';

                // First remove all visible points/lines from previous selection
                document.querySelectorAll('.selection-point, .selection-line').forEach(el => el.remove());

                areas.forEach((area, index) => {
                    const areaItem = document.createElement('div');
                    areaItem.className = `area-item ${index === activeAreaIndex ? 'active' : ''}`;
                    areaItem.innerHTML = `
            <div class="area-preview" style="background-image: url(${area.pattern})"></div>
            <span>Area ${index + 1}</span>
            <button class="delete-area" data-index="${index}">Delete</button>
        `;
                

                    areaItem.addEventListener('click', (e) => {
                        if (!e.target.classList.contains('delete-area')) {
                            activeAreaIndex = index;
                            updateAreasList();

                            // Show points and lines for the selected area
                            showAreaPoints(area);

                            patternOptions.forEach(opt => {
                                opt.classList.toggle('selected', opt.dataset.pattern === area.pattern);
                                if (opt.dataset.pattern === area.pattern) {
                                    selectedPattern = area.pattern;
                                }
                            });
                        }
                    });

                    const deleteBtn = areaItem.querySelector('.delete-area');
                    deleteBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        areas.splice(index, 1);
                        if (activeAreaIndex === index) {
                            activeAreaIndex = -1;
                        } else if (activeAreaIndex > index) {
                            activeAreaIndex--;
                        }
                        updateAreasList();
                        updateBackground();
                        applyChanges();
                    });

                    areasContainer.appendChild(areaItem);
                });
            }


            function resetSelection() {
                currentPoints = [];
                areas = [];
                activeAreaIndex = -1;

                pointElements.forEach(el => el.remove());
                lineElements.forEach(el => el.remove());
                pointElements = [];
                lineElements = [];

                clearCanvas(true);
                bgCtx.clearRect(0, 0, backgroundCanvas.width, backgroundCanvas.height);

                isSelecting = false;
                startBtn.disabled = false;
                finishBtn.disabled = true;
           //     applyBtn.disabled = true;
                downloadBtn.disabled = true;
                targetImage.style.cursor = 'default';

                originalImageData = null;
                updateAreasList();
            }

            // Event listeners
            imageUpload.addEventListener('change', function (e) {
                imageWrapper.style.display="block";
                if (e.target.files && e.target.files[0]) {
                    const reader = new FileReader();
                    reader.onload = function (event) {
                        targetImage.onload = function () {
                            initCanvas();
                            resetSelection();
                        };
                        targetImage.src = event.target.result;
                    };
                    reader.readAsDataURL(e.target.files[0]);
                }
            });

            patternOptions.forEach(option => {
                option.addEventListener('click', function () {
                    patternOptions.forEach(opt => opt.classList.remove('selected'));
                    this.classList.add('selected');
                    selectedPattern = this.dataset.pattern;

                    if (activeAreaIndex >= 0) {
                        areas[activeAreaIndex].pattern = selectedPattern;
                        updateAreasList();
                        showAreaPoints(areas[activeAreaIndex]);
                        updateBackground();
                        applyChanges();
                    }
                });
            });

            startBtn.addEventListener('click', function () {
                if (isSelecting) return;
                isSelecting = true;
                startBtn.disabled = true;
                finishBtn.disabled = false;
               // applyBtn.disabled = true;
                targetImage.style.cursor = 'crosshair';
                pointElements.forEach(el => el.remove());
                lineElements.forEach(el => el.remove());
                pointElements = [];
                lineElements = [];

                activeAreaIndex = -1;
                updateAreasList();
            });

            finishBtn.addEventListener('click', function () {
                if (currentPoints.length < 3) {
                    alert('Изберете поне 3 точки.');
                    return;
                }
                document.getElementById("areas-list").style.display="block";
                if (currentPoints.length > 2) {
                    createLine(currentPoints[currentPoints.length - 1], currentPoints[0]);
                }

                areas.push({
                    points: [...currentPoints],
                    pattern: selectedPattern
                });

                isSelecting = false;
                currentPoints = [];
                startBtn.disabled = false;
                finishBtn.disabled = true;
                //applyBtn.disabled = false;
                targetImage.style.cursor = 'default';

                if (!originalImageData) {
                    storeOriginalImage();
                }

                activeAreaIndex = areas.length - 1;
                updateAreasList();
                updateBackground();
                applyChanges();
            });

          //  applyBtn.addEventListener('click', applyChanges);
            resetBtn.addEventListener('click', resetSelection);
            downloadBtn.addEventListener('click', downloadImage);

            imageWrapper.addEventListener('click', function (e) {
                if (!isSelecting) return;

                const rect = targetImage.getBoundingClientRect();
                const displayX = e.clientX - rect.left;
                const displayY = e.clientY - rect.top;

                const naturalCoords = displayToNatural(displayX, displayY);

                currentPoints.push({
                    displayX, displayY,
                    naturalX: naturalCoords.x,
                    naturalY: naturalCoords.y
                });

                const pointElement = document.createElement('div');
                pointElement.className = 'selection-point';
                pointElement.style.left = `${displayX}px`;
                pointElement.style.top = `${displayY}px`;
                imageWrapper.appendChild(pointElement);
                pointElements.push(pointElement);

                if (currentPoints.length > 1) {
                    createLine(currentPoints[currentPoints.length - 2], currentPoints[currentPoints.length - 1]);
                }
            });

            // Initialize
            loadPatternImages();
            targetImage.onload = function () {
                initCanvas();
            };

            function showAreaPoints(area) {
                if (!area) return;

                // Create and show points
                area.points.forEach(point => {
                    const pointElement = document.createElement('div');
                    pointElement.className = 'selection-point selected';
                    pointElement.style.left = `${point.displayX}px`;
                    pointElement.style.top = `${point.displayY}px`;
                    imageWrapper.appendChild(pointElement);
                });

                // Create and show lines between points
                for (let i = 0; i < area.points.length; i++) {
                    const point1 = area.points[i];
                    const point2 = area.points[(i + 1) % area.points.length];

                    const lineElement = document.createElement('div');
                    lineElement.className = 'selection-line selected';

                    const dx = point2.displayX - point1.displayX;
                    const dy = point2.displayY - point1.displayY;
                    const length = Math.sqrt(dx * dx + dy * dy);
                    const angle = Math.atan2(dy, dx) * 180 / Math.PI;

                    lineElement.style.width = `${length}px`;
                    lineElement.style.left = `${point1.displayX}px`;
                    lineElement.style.top = `${point1.displayY}px`;
                    lineElement.style.transformOrigin = '0 0';
                    lineElement.style.transform = `rotate(${angle}deg)`;

                    imageWrapper.appendChild(lineElement);
                }
            }
        });