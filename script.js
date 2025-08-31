class BlockInventorySystem {
    constructor() {
        this.draggedElement = null;
        this.connections = [];
        this.placedBlocks = [];
        this.nextBlockId = 0;
        this.init();
    }

    init() {
        this.setupDragAndDrop();
        this.createInitialConnectionPoint();
    }

    setupDragAndDrop() {
        const inventory = document.getElementById('inventory');
        const memoryUI = document.getElementById('memory-ui');

        inventory.addEventListener('dragstart', (e) => {
            if (e.target.classList.contains('block')) {
                this.draggedElement = e.target.cloneNode(true);
                this.draggedElement.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'copy';
            }
        });

        inventory.addEventListener('dragend', (e) => {
            if (e.target.classList.contains('block')) {
                e.target.classList.remove('dragging');
            }
        });

        memoryUI.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            this.showDropZone(e);
        });

        memoryUI.addEventListener('dragleave', (e) => {
            this.hideDropZones();
        });

        memoryUI.addEventListener('drop', (e) => {
            e.preventDefault();
            this.handleDrop(e);
            this.hideDropZones();
        });
    }

    createInitialConnectionPoint() {
        const faceConnections = document.getElementById('face-connections');
        const point = this.createConnectionPoint('purple');
        point.setAttribute('data-connection-for', 'face');
        point.setAttribute('data-slot', '0');
        faceConnections.appendChild(point);
        this.addTooltip(point, 'Drop Purple Block Here');
    }

    createConnectionPoint(type = 'purple') {
        const point = document.createElement('div');
        point.className = `connection-point ${type === 'orange' ? 'orange-point' : ''}`;
        return point;
    }

    showDropZone(e) {
        if (!this.draggedElement) return;

        const type = this.draggedElement.getAttribute('data-type');
        const connectionPoints = document.querySelectorAll('.connection-point');
        
        connectionPoints.forEach(point => {
            const expectedType = point.classList.contains('orange-point') ? 'orange' : 'purple';
            if (expectedType === type && !point.hasAttribute('data-connected')) {
                point.style.transform = 'scale(1.3)';
                point.style.background = type === 'purple' 
                    ? 'rgba(139, 92, 246, 0.7)' 
                    : 'rgba(251, 146, 60, 0.7)';
            }
        });
    }

    hideDropZones() {
        const connectionPoints = document.querySelectorAll('.connection-point');
        connectionPoints.forEach(point => {
            if (!point.hasAttribute('data-connected')) {
                point.style.transform = '';
                point.style.background = '';
            }
        });
    }

    handleDrop(e) {
        if (!this.draggedElement) return;

        const memoryUI = document.getElementById('memory-ui');
        const rect = memoryUI.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const connectionPoint = this.getClosestConnectionPoint(x, y);
        
        if (connectionPoint && this.canConnect(connectionPoint, this.draggedElement)) {
            this.placeBlock(connectionPoint, this.draggedElement);
        }

        this.draggedElement = null;
    }

    getClosestConnectionPoint(x, y) {
        const points = document.querySelectorAll('.connection-point:not([data-connected])');
        let closest = null;
        let minDistance = 50;

        points.forEach(point => {
            const rect = point.getBoundingClientRect();
            const memoryRect = document.getElementById('memory-ui').getBoundingClientRect();
            const pointX = rect.left + rect.width / 2 - memoryRect.left;
            const pointY = rect.top + rect.height / 2 - memoryRect.top;
            const distance = Math.sqrt(Math.pow(x - pointX, 2) + Math.pow(y - pointY, 2));

            if (distance < minDistance) {
                minDistance = distance;
                closest = point;
            }
        });

        return closest;
    }

    canConnect(point, block) {
        const blockType = block.getAttribute('data-type');
        const expectedType = point.classList.contains('orange-point') ? 'orange' : 'purple';
        return blockType === expectedType;
    }

    placeBlock(connectionPoint, block) {
        const blockId = `block-${this.nextBlockId++}`;
        const blockType = block.getAttribute('data-type');
        const blockSize = block.getAttribute('data-size');
        
        const placedBlock = document.createElement('div');
        placedBlock.className = `placed-block ${blockType}-block`;
        placedBlock.id = blockId;
        placedBlock.setAttribute('data-type', blockType);
        placedBlock.setAttribute('data-size', blockSize);
        placedBlock.innerHTML = block.innerHTML;
        placedBlock.style.width = block.style.width || (blockType === 'purple' 
            ? `${140 + (blockSize - 1) * 40}px` 
            : `${120 + (blockSize - 1) * 40}px`);

        const connectionsArea = document.getElementById('connections-area');
        connectionsArea.appendChild(placedBlock);

        const connectedTo = connectionPoint.getAttribute('data-connection-for');
        const position = this.calculateBlockPosition(connectionPoint, placedBlock, connectedTo);
        placedBlock.style.left = `${position.x}px`;
        placedBlock.style.top = `${position.y}px`;

        connectionPoint.setAttribute('data-connected', blockId);
        connectionPoint.style.display = 'none';

        if (blockType === 'purple') {
            this.addOrangeConnectionPoint(placedBlock);
            this.addMorePurpleConnectionPoints(connectedTo);
        }

        this.drawConnection(connectedTo, placedBlock, blockType);
        
        this.checkForCompleteConnection(placedBlock);
        
        this.createSparkEffect(position.x + 50, position.y + 30);

        this.placedBlocks.push({
            id: blockId,
            element: placedBlock,
            type: blockType,
            connectedTo: connectedTo
        });
    }

    calculateBlockPosition(connectionPoint, block, connectedTo) {
        const memoryRect = document.getElementById('memory-ui').getBoundingClientRect();
        const pointRect = connectionPoint.getBoundingClientRect();
        
        let x, y;
        
        if (connectedTo === 'face') {
            const faceNode = document.getElementById('face-node');
            const faceRect = faceNode.getBoundingClientRect();
            x = faceRect.right - memoryRect.left + 50;
            
            // Calculate vertical position based on slot number
            const slot = parseInt(connectionPoint.getAttribute('data-slot') || '0');
            const baseY = faceRect.top + faceRect.height / 2 - memoryRect.top;
            const verticalSpacing = 80; // Space between blocks
            
            if (slot === 0) {
                y = baseY - 30; // Center position for first block
            } else if (slot === 1) {
                y = baseY - verticalSpacing - 30; // Above center
            } else if (slot === 2) {
                y = baseY + verticalSpacing - 30; // Below center
            } else {
                y = baseY + (slot - 1) * verticalSpacing - 30;
            }
        } else {
            const parentBlock = document.getElementById(connectedTo);
            const parentRect = parentBlock.getBoundingClientRect();
            x = parentRect.right - memoryRect.left + 30;
            y = pointRect.top - memoryRect.top - 15;
        }
        
        return { x, y };
    }

    addOrangeConnectionPoint(purpleBlock) {
        const point = this.createConnectionPoint('orange');
        point.setAttribute('data-connection-for', purpleBlock.id);
        point.style.position = 'absolute';
        point.style.right = '-15px';
        point.style.top = '50%';
        point.style.transform = 'translateY(-50%)';
        purpleBlock.appendChild(point);
        this.addTooltip(point, 'Drop Orange Block Here');
    }

    addMorePurpleConnectionPoints(connectedTo) {
        if (connectedTo === 'face') {
            const faceConnections = document.getElementById('face-connections');
            const existingPoints = faceConnections.querySelectorAll('.connection-point');
            const connectedCount = Array.from(existingPoints).filter(p => p.hasAttribute('data-connected')).length;
            
            if (connectedCount === 1 && existingPoints.length < 3) {
                for (let i = 1; i <= 2; i++) {
                    const point = this.createConnectionPoint('purple');
                    point.setAttribute('data-connection-for', 'face');
                    point.setAttribute('data-slot', i);
                    faceConnections.appendChild(point);
                    this.addTooltip(point, 'Drop Purple Block Here');
                }
            }
        }
    }

    drawConnection(fromId, toElement, type) {
        const svg = document.getElementById('connection-lines');
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        line.classList.add('connection-line');
        if (type === 'orange') {
            line.classList.add('orange-line');
        }

        const updateLine = () => {
            const memoryRect = document.getElementById('memory-ui').getBoundingClientRect();
            let fromRect, startX, startY;
            
            if (fromId === 'face') {
                const faceNode = document.getElementById('face-node');
                fromRect = faceNode.getBoundingClientRect();
                startX = fromRect.right - memoryRect.left;
                startY = fromRect.top + fromRect.height / 2 - memoryRect.top;
            } else {
                const fromElement = document.getElementById(fromId);
                fromRect = fromElement.getBoundingClientRect();
                startX = fromRect.right - memoryRect.left;
                startY = fromRect.top + fromRect.height / 2 - memoryRect.top;
            }
            
            const toRect = toElement.getBoundingClientRect();
            const endX = toRect.left - memoryRect.left;
            const endY = toRect.top + toRect.height / 2 - memoryRect.top;
            
            const midX = (startX + endX) / 2;
            const path = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;
            line.setAttribute('d', path);
        };

        updateLine();
        svg.appendChild(line);
        
        this.connections.push({
            from: fromId,
            to: toElement.id,
            line: line,
            updateFn: updateLine
        });
    }

    checkForCompleteConnection(block) {
        const blockType = block.getAttribute('data-type');
        
        if (blockType === 'orange') {
            const parentId = Array.from(document.querySelectorAll('.connection-point[data-connected]'))
                .find(p => p.getAttribute('data-connected') === block.id)
                ?.getAttribute('data-connection-for');
            
            if (parentId) {
                const purpleBlock = document.getElementById(parentId);
                if (purpleBlock) {
                    this.activateConnection(purpleBlock, block);
                }
            }
        }
    }

    activateConnection(purpleBlock, orangeBlock) {
        purpleBlock.classList.add('connected');
        orangeBlock.classList.add('connected');
        
        this.createLongSparkEffect(purpleBlock, orangeBlock);
        
        setTimeout(() => {
            this.showSuccessMessage();
        }, 500);
    }

    createSparkEffect(x, y) {
        const memoryUI = document.getElementById('memory-ui');
        
        for (let i = 0; i < 8; i++) {
            setTimeout(() => {
                const spark = document.createElement('div');
                spark.className = 'spark';
                spark.style.left = `${x}px`;
                spark.style.top = `${y}px`;
                spark.style.setProperty('--x', `${(Math.random() - 0.5) * 50}px`);
                spark.style.setProperty('--y', `${(Math.random() - 0.5) * 50}px`);
                memoryUI.appendChild(spark);
                
                setTimeout(() => spark.remove(), 1000);
            }, i * 50);
        }
    }

    createLongSparkEffect(purpleBlock, orangeBlock) {
        const interval = setInterval(() => {
            const purpleRect = purpleBlock.getBoundingClientRect();
            const orangeRect = orangeBlock.getBoundingClientRect();
            const memoryRect = document.getElementById('memory-ui').getBoundingClientRect();
            
            const startX = purpleRect.right - memoryRect.left;
            const startY = purpleRect.top + purpleRect.height / 2 - memoryRect.top;
            const endX = orangeRect.left - memoryRect.left;
            const endY = orangeRect.top + orangeRect.height / 2 - memoryRect.top;
            
            const progress = Math.random();
            const x = startX + (endX - startX) * progress;
            const y = startY + (endY - startY) * progress;
            
            this.createSparkEffect(x, y);
        }, 200);
        
        setTimeout(() => clearInterval(interval), 3000);
    }

    addTooltip(element, text) {
        element.addEventListener('mouseenter', (e) => {
            const tooltip = document.createElement('div');
            tooltip.className = 'tooltip';
            tooltip.textContent = text;
            tooltip.style.left = `${e.pageX + 10}px`;
            tooltip.style.top = `${e.pageY - 30}px`;
            document.body.appendChild(tooltip);
            element.tooltip = tooltip;
        });
        
        element.addEventListener('mouseleave', () => {
            if (element.tooltip) {
                element.tooltip.remove();
                element.tooltip = null;
            }
        });
    }

    showSuccessMessage() {
        const message = document.createElement('div');
        message.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            color: white;
            padding: 15px 25px;
            border-radius: 8px;
            font-weight: bold;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            animation: slideIn 0.5s ease;
            z-index: 1000;
        `;
        message.textContent = 'Connection Complete! ⚡';
        document.body.appendChild(message);
        
        setTimeout(() => {
            message.style.animation = 'slideOut 0.5s ease';
            setTimeout(() => message.remove(), 500);
        }, 3000);
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

document.addEventListener('DOMContentLoaded', () => {
    new BlockInventorySystem();
});