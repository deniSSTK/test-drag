document.addEventListener('DOMContentLoaded', function() {
    const textInput = document.getElementById('textInput');
    const submitBtn = document.getElementById('submitBtn');
    const resultText = document.getElementById('resultText');
    const resultSection = document.getElementById('resultSection');

    let isDragging = false;
    let isSelecting = false;
    let selectionStart = null;
    let selectionRect = null;
    let selectedChars = new Set();
    let draggedChars = [];
    let mouseDownTime = 0;
    let mouseDownTarget = null;

    submitBtn.addEventListener('click', function() {
        const text = textInput.value.trim();
        if (text) {
            displayText(text);
        }
    });

    textInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            submitBtn.click();
        }
    });

    function displayText(text) {
        resultText.innerHTML = '';
        selectedChars.clear();

        for (let i = 0; i < text.length; i++) {
            const charSpan = document.createElement('span');
            charSpan.className = 'char';
            charSpan.textContent = text[i];
            charSpan.dataset.index = i;

            charSpan.addEventListener('mousedown', handleMouseDown);

            resultText.appendChild(charSpan);
        }
    }

    function handleMouseDown(e) {
        mouseDownTime = Date.now();
        mouseDownTarget = e.target;
        const charElement = e.target;
        const charIndex = parseInt(charElement.dataset.index);

        const isCtrlPressed = e.ctrlKey || e.metaKey;

        if (!isCtrlPressed) {
            if (!selectedChars.has(charIndex)) {
                clearSelection();
            }
            if (!selectedChars.has(charIndex)) {
                selectedChars.add(charIndex);
                charElement.classList.add('selected');
            }
        } else {
            if (selectedChars.has(charIndex)) {
                selectedChars.delete(charIndex);
                charElement.classList.remove('selected');
            } else {
                selectedChars.add(charIndex);
                charElement.classList.add('selected');
            }
        }

        document.addEventListener('mousemove', handleDragStart);
        document.addEventListener('mouseup', handleMouseUp);

        e.preventDefault();
    }

    function handleDragStart(e) {
        if (Date.now() - mouseDownTime > 100 ||
            Math.abs(e.clientX - mouseDownTarget.getBoundingClientRect().left) > 5 ||
            Math.abs(e.clientY - mouseDownTarget.getBoundingClientRect().top) > 5) {

            document.removeEventListener('mousemove', handleDragStart);
            document.removeEventListener('mouseup', handleMouseUp);

            if (selectedChars.size > 0) {
                startDragging(e);
            }
        }
    }

    function handleMouseUp(e) {
        document.removeEventListener('mousemove', handleDragStart);
        document.removeEventListener('mouseup', handleMouseUp);
    }

    function startDragging(e) {
        isDragging = true;

        draggedChars = Array.from(selectedChars).map(index => {
            const char = document.querySelector(`.char[data-index="${index}"]`);
            const rect = char.getBoundingClientRect();
            return {
                element: char,
                index: index,
                originalX: rect.left,
                originalY: rect.top,
                offsetX: e.clientX - rect.left,
                offsetY: e.clientY - rect.top
            };
        });

        draggedChars.forEach(char => {
            char.element.style.left = (e.clientX - char.offsetX) + 'px';
            char.element.style.top = (e.clientY - char.offsetY) + 'px';
            char.element.classList.add('dragging');
        });

        document.addEventListener('mousemove', handleDrag);
        document.addEventListener('mouseup', stopDrag);
    }

    function handleDrag(e) {
        if (!isDragging) return;

        draggedChars.forEach(char => {
            char.element.style.left = (e.clientX - char.offsetX) + 'px';
            char.element.style.top = (e.clientY - char.offsetY) + 'px';
        });
    }

    function stopDrag(e) {
        if (!isDragging) return;

        const allChars = Array.from(document.querySelectorAll('.char:not(.dragging)'));
        let closestChar = null;
        let minDistance = Infinity;

        allChars.forEach(char => {
            const rect = char.getBoundingClientRect();
            const charCenterX = rect.left + rect.width / 2;
            const charCenterY = rect.top + rect.height / 2;

            const distance = Math.sqrt(
                Math.pow(e.clientX - charCenterX, 2) +
                Math.pow(e.clientY - charCenterY, 2)
            );

            if (distance < minDistance) {
                minDistance = distance;
                closestChar = char;
            }
        });

        if (closestChar && minDistance < 50) {
            const closestIndex = parseInt(closestChar.dataset.index);

            if (!selectedChars.has(closestIndex)) {
                insertCharactersAtPosition(draggedChars, closestChar);
            } else {
                resetCharPositions();
            }
        } else {
            draggedChars.forEach(char => {
                char.element.classList.remove('dragging');
                char.element.style.position = 'fixed';
            });
        }

        document.removeEventListener('mousemove', handleDrag);
        document.removeEventListener('mouseup', stopDrag);
        isDragging = false;
    }

    function insertCharactersAtPosition(draggedChars, targetChar) {
        const targetIndex = parseInt(targetChar.dataset.index);
        const allChars = Array.from(document.querySelectorAll('.char'));

        let insertIndex = targetIndex;

        const draggedIndices = Array.from(selectedChars).sort((a, b) => a - b);
        if (draggedIndices.length > 0 && draggedIndices[0] > targetIndex) {
            insertIndex = targetIndex;
        } else {
            const targetRect = targetChar.getBoundingClientRect();
            const draggedFirst = draggedChars[0].element.getBoundingClientRect();

            if (draggedFirst.left < targetRect.left) {
                insertIndex = targetIndex;
            } else {
                insertIndex = targetIndex + 1;
            }
        }

        const newCharsOrder = [];
        const draggedIndicesSet = new Set(selectedChars);

        for (let i = 0; i < allChars.length; i++) {
            const char = allChars[i];
            const index = parseInt(char.dataset.index);

            if (draggedIndicesSet.has(index)) continue;

            if (newCharsOrder.length === insertIndex) {
                draggedChars.forEach(draggedChar => {
                    newCharsOrder.push(draggedChar.element);
                });
            }
            newCharsOrder.push(char);
        }

        if (newCharsOrder.length < allChars.length) {
            draggedChars.forEach(draggedChar => {
                newCharsOrder.push(draggedChar.element);
            });
        }

        resultText.innerHTML = '';
        newCharsOrder.forEach((char, index) => {
            char.style.position = '';
            char.style.left = '';
            char.style.top = '';
            char.classList.remove('dragging', 'selected');
            char.dataset.index = index;
            resultText.appendChild(char);
        });

        clearSelection();
    }

    function resetCharPositions() {
        draggedChars.forEach(char => {
            char.element.style.position = '';
            char.style.left = '';
            char.style.top = '';
            char.element.classList.remove('dragging');
        });
    }

    function clearSelection() {
        selectedChars.clear();
        document.querySelectorAll('.char.selected').forEach(char => {
            char.classList.remove('selected');
        });
    }

    resultSection.addEventListener('mousedown', startRectSelection);
    document.addEventListener('mousemove', updateRectSelection);
    document.addEventListener('mouseup', stopRectSelection);

    function startRectSelection(e) {
        if (e.target.classList.contains('char')) {
            return;
        }

        isSelecting = true;
        const rect = resultSection.getBoundingClientRect();
        selectionStart = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };

        const isCtrlPressed = e.ctrlKey || e.metaKey;

        if (!isCtrlPressed) {
            clearSelection();
        }

        selectionRect = document.createElement('div');
        selectionRect.className = 'selection-rect';
        selectionRect.style.left = selectionStart.x + 'px';
        selectionRect.style.top = selectionStart.y + 'px';
        selectionRect.style.width = '0';
        selectionRect.style.height = '0';
        resultSection.appendChild(selectionRect);

        e.preventDefault();
    }

    function updateRectSelection(e) {
        if (!isSelecting || !selectionStart) return;

        const rect = resultSection.getBoundingClientRect();
        const currentX = e.clientX - rect.left;
        const currentY = e.clientY - rect.top;

        const isCtrlPressed = e.ctrlKey || e.metaKey;

        const left = Math.min(selectionStart.x, currentX);
        const top = Math.min(selectionStart.y, currentY);
        const width = Math.abs(currentX - selectionStart.x);
        const height = Math.abs(currentY - selectionStart.y);

        selectionRect.style.left = left + 'px';
        selectionRect.style.top = top + 'px';
        selectionRect.style.width = width + 'px';
        selectionRect.style.height = height + 'px';

        highlightCharsInRect(left, top, width, height, isCtrlPressed);
    }

    function stopRectSelection() {
        if (!isSelecting) return;

        isSelecting = false;
        if (selectionRect) {
            selectionRect.remove();
            selectionRect = null;
        }
        selectionStart = null;
    }

    function highlightCharsInRect(left, top, width, height, isCtrlPressed) {
        const chars = document.querySelectorAll('.char');
        chars.forEach(char => {
            const charRect = char.getBoundingClientRect();
            const sectionRect = resultSection.getBoundingClientRect();

            const charLeft = charRect.left - sectionRect.left;
            const charTop = charRect.top - sectionRect.top;
            const charRight = charLeft + charRect.width;
            const charBottom = charTop + charRect.height;

            const isInRect = charLeft < left + width &&
                charRight > left &&
                charTop < top + height &&
                charBottom > top;

            const index = parseInt(char.dataset.index);

            if (isInRect) {
                if (!isCtrlPressed || !selectedChars.has(index)) {
                    selectedChars.add(index);
                    char.classList.add('selected');
                }
            } else if (!isCtrlPressed) {
                if (selectedChars.has(index)) {
                    selectedChars.delete(index);
                    char.classList.remove('selected');
                }
            }
        });
    }
});