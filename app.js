class TreeNode {
    constructor(value, type, id) {
        this.value = value;
        this.type = type;
        this.id = id;
        this.left = null;
        this.right = null;
        this._x = 0;
        this._y = 0;
        this._width = 0;
    }
}

const NODE_W = 50;
const NODE_H = 40;
const LEVEL_H = 90;
const GAP = 10;

let tree = null;
let nodeIdCounter = 0;
let parsedTree = null;

const LANCZOS_G = 7;
const LANCZOS_COEFF = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
];

function gamma(z) {
    if (z < 0.5) {
        return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
    }
    z -= 1;
    let x = LANCZOS_COEFF[0];
    for (let i = 1; i < LANCZOS_G + 2; i++) {
        x += LANCZOS_COEFF[i] / (z + i);
    }
    const t = z + LANCZOS_G + 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

function factorial(n) {
    if (n < 0) return NaN;
    if (n === 0 || n === 1) return 1;
    if (n === Math.floor(n) && n <= 170) {
        let result = 1;
        for (let i = 2; i <= n; i++) result *= i;
        return result;
    }
    return gamma(n + 1);
}

function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById(tabName).classList.add('active');
}

function openAddNodeModal() {
    document.getElementById('addNodeModal').classList.add('active');
}

function closeAddNodeModal() {
    document.getElementById('addNodeModal').classList.remove('active');
    document.getElementById('nodeValue').value = '';
    document.getElementById('parentValue').value = '';
    document.getElementById('varNameValue').value = '';
}

function updateNodeForm() {
    const type = document.getElementById('nodeType').value;
    document.getElementById('numberInput').style.display = type === 'number' ? 'block' : 'none';
    document.getElementById('variableInput').style.display = type === 'variable' ? 'block' : 'none';
    document.getElementById('operatorInput').style.display = (type === 'binary' || type === 'unary') ? 'block' : 'none';
}

function addNode() {
    const type = document.getElementById('nodeType').value;
    const parentId = document.getElementById('parentValue').value;
    const position = document.getElementById('positionValue').value;

    let value;
    if (type === 'number') {
        value = parseFloat(document.getElementById('nodeValue').value);
        if (isNaN(value)) { alert('Por favor ingrese un número válido'); return; }
    } else if (type === 'variable') {
        value = document.getElementById('varNameValue').value.trim();
        if (!value) { alert('Por favor ingrese un nombre de variable'); return; }
    } else {
        value = document.getElementById('operatorValue').value;
    }

    const newNode = new TreeNode(value, type, nodeIdCounter++);

    if (!parentId && parentId !== 0) {
        if (tree === null) { tree = newNode; }
        else { alert('Ya existe una raíz. Especifique un nodo padre.'); return; }
    } else {
        const parent = findNodeById(tree, parseInt(parentId));
        if (!parent) { alert('Nodo padre no encontrado'); return; }
        if (position === 'left') {
            if (parent.left) { alert('La posición izquierda ya está ocupada'); return; }
            parent.left = newNode;
        } else {
            if (parent.right) { alert('La posición derecha ya está ocupada'); return; }
            parent.right = newNode;
        }
    }

    closeAddNodeModal();
    renderTree(tree, 'treeDisplay');
    updateTraversals(tree, 'preorder', 'inorder', 'postorder');
}

function findNodeById(node, id) {
    if (!node) return null;
    if (node.id === id) return node;
    return findNodeById(node.left, id) || findNodeById(node.right, id);
}

function clearTree() {
    tree = null;
    nodeIdCounter = 0;
    document.getElementById('treeDisplay').innerHTML = '';
    document.getElementById('preorder').textContent = '-';
    document.getElementById('inorder').textContent = '-';
    document.getElementById('postorder').textContent = '-';
    document.getElementById('result').style.display = 'none';
}

function measureWidth(node) {
    if (!node) return 0;
    if (!node.left && !node.right) { node._width = NODE_W; return NODE_W; }
    if (node.left && node.right) {
        const lw = measureWidth(node.left);
        const rw = measureWidth(node.right);
        node._width = lw + rw + GAP;
        return node._width;
    }
    const cw = measureWidth(node.left || node.right);
    node._width = cw;
    return node._width;
}

function assignPositions(node, startX, level) {
    if (!node) return;
    node._y = level * LEVEL_H + NODE_H / 2;
    if (!node.left && !node.right) { node._x = startX + node._width / 2; return; }
    if (node.left && node.right) {
        const lw = node.left._width;
        assignPositions(node.left, startX, level + 1);
        assignPositions(node.right, startX + lw + GAP, level + 1);
        node._x = startX + node._width / 2;
    } else {
        const child = node.left || node.right;
        assignPositions(child, startX, level + 1);
        node._x = startX + node._width / 2;
    }
}

function renderTree(root, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    if (!root) {
        container.innerHTML = '<p style="text-align: center; color: #718096; padding: 40px;">Árbol vacío</p>';
        return;
    }

    const totalWidth = measureWidth(root);
    assignPositions(root, 0, 0);

    const nodes = [];
    const edges = [];
    collectNodesAndEdges(root, nodes, edges);

    const maxLevel = getMaxLevel(root, 0);
    const totalHeight = (maxLevel + 1) * LEVEL_H + NODE_H;
    const padding = 20;

    const wrapper = document.createElement('div');
    wrapper.className = 'tree-wrapper';
    wrapper.style.width = (totalWidth + padding * 2) + 'px';
    wrapper.style.height = totalHeight + 'px';

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'tree-svg');
    svg.setAttribute('width', totalWidth + padding * 2);
    svg.setAttribute('height', totalHeight);
    svg.style.width = (totalWidth + padding * 2) + 'px';
    svg.style.height = totalHeight + 'px';

    for (const edge of edges) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', edge.parentX + padding);
        line.setAttribute('y1', edge.parentY + padding);
        line.setAttribute('x2', edge.childX + padding);
        line.setAttribute('y2', edge.childY + padding);
        svg.appendChild(line);
    }
    wrapper.appendChild(svg);

    for (const n of nodes) {
        const div = document.createElement('div');
        div.className = 'tree-node ' + n.type;
        div.textContent = n.value;
        div.title = 'ID: ' + n.id;
        div.style.left = (n._x + padding) + 'px';
        div.style.top = (n._y + padding) + 'px';
        div.style.marginTop = (-NODE_H / 2) + 'px';
        wrapper.appendChild(div);
    }

    container.appendChild(wrapper);
}

function collectNodesAndEdges(node, nodes, edges) {
    if (!node) return;
    nodes.push(node);
    if (node.left) {
        edges.push({ parentX: node._x, parentY: node._y, childX: node.left._x, childY: node.left._y });
        collectNodesAndEdges(node.left, nodes, edges);
    }
    if (node.right) {
        edges.push({ parentX: node._x, parentY: node._y, childX: node.right._x, childY: node.right._y });
        collectNodesAndEdges(node.right, nodes, edges);
    }
}

function getMaxLevel(node, level) {
    if (!node) return level - 1;
    return Math.max(getMaxLevel(node.left, level + 1), getMaxLevel(node.right, level + 1));
}

function preorderTraversal(node, result = []) {
    if (!node) return result;
    result.push(node.value);
    preorderTraversal(node.left, result);
    preorderTraversal(node.right, result);
    return result;
}

function inorderTraversal(node, result = []) {
    if (!node) return result;
    inorderTraversal(node.left, result);
    result.push(node.value);
    inorderTraversal(node.right, result);
    return result;
}

function postorderTraversal(node, result = []) {
    if (!node) return result;
    postorderTraversal(node.left, result);
    postorderTraversal(node.right, result);
    result.push(node.value);
    return result;
}

function updateTraversals(root, preId, inId, postId) {
    const pre = preorderTraversal(root);
    const ino = inorderTraversal(root);
    const post = postorderTraversal(root);
    document.getElementById(preId).textContent = pre.length ? pre.join(' ') : '-';
    document.getElementById(inId).textContent = ino.length ? ino.join(' ') : '-';
    document.getElementById(postId).textContent = post.length ? post.join(' ') : '-';
}

function hasVariables(node) {
    if (!node) return false;
    if (node.type === 'variable') return true;
    return hasVariables(node.left) || hasVariables(node.right);
}

function getVariables(node, vars = new Set()) {
    if (!node) return vars;
    if (node.type === 'variable') vars.add(node.value);
    getVariables(node.left, vars);
    getVariables(node.right, vars);
    return vars;
}

function toString(node) {
    if (!node) return '';
    if (node.type === 'number') return String(node.value);
    if (node.type === 'variable') return String(node.value);
    if (node.type === 'unary') {
        const child = toString(node.left);
        if (node.value === '√') return '√(' + child + ')';
        if (node.value === '!') return '(' + child + ')!';
        if (node.value === 'd') return "d/dx(" + child + ')';
        if (node.value === 'ln') return 'ln(' + child + ')';
        return node.value + '(' + child + ')';
    }
    if (node.type === 'binary') {
        const left = toString(node.left);
        const right = toString(node.right);
        const lp = needsParens(node.left, node.value, 'left');
        const rp = needsParens(node.right, node.value, 'right');
        return (lp ? '(' + left + ')' : left) + ' ' + node.value + ' ' + (rp ? '(' + right + ')' : right);
    }
    return String(node.value);
}

function needsParens(child, parentOp, side) {
    if (!child || child.type === 'number' || child.type === 'variable') return false;
    if (child.type === 'unary') return true;
    if (child.type !== 'binary') return false;
    const prec = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
    const cp = prec[child.value] || 0;
    const pp = prec[parentOp] || 0;
    if (cp < pp) return true;
    if (cp === pp && side === 'right' && (parentOp === '-' || parentOp === '/')) return true;
    return false;
}

function evaluateNumeric(node) {
    if (!node) return NaN;
    if (node.type === 'number') return node.value;
    if (node.type === 'variable') return NaN;
    if (node.type === 'binary') {
        const l = evaluateNumeric(node.left);
        const r = evaluateNumeric(node.right);
        if (isNaN(l) || isNaN(r)) return NaN;
        switch (node.value) {
            case '+': return l + r;
            case '-': return l - r;
            case '*': return l * r;
            case '/': return r !== 0 ? l / r : NaN;
            case '^': return Math.pow(l, r);
            default: return NaN;
        }
    }
    if (node.type === 'unary') {
        const c = evaluateNumeric(node.left);
        if (isNaN(c)) return NaN;
        switch (node.value) {
            case '√': return Math.sqrt(c);
            case '!': return factorial(c);
            case 'd': return 0;
            case 'ln': return Math.log(c);
            default: return NaN;
        }
    }
    return NaN;
}

function substitute(node, varValues) {
    if (!node) return null;
    if (node.type === 'variable') {
        const val = varValues[node.value];
        if (val !== undefined) return new TreeNode(val, 'number', -1);
        return new TreeNode(node.value, 'variable', -1);
    }
    if (node.type === 'number') return new TreeNode(node.value, 'number', -1);
    const newNode = new TreeNode(node.value, node.type, -1);
    newNode.left = substitute(node.left, varValues);
    newNode.right = substitute(node.right, varValues);
    return newNode;
}

function differentiate(node, variable) {
    if (!node) return new TreeNode(0, 'number', -1);
    if (node.type === 'number') return new TreeNode(0, 'number', -1);
    if (node.type === 'variable') {
        return node.value === variable ? new TreeNode(1, 'number', -1) : new TreeNode(0, 'number', -1);
    }
    if (node.type === 'unary') {
        const child = node.left;
        const childDeriv = differentiate(child, variable);
        if (node.value === '√') {
            const two = new TreeNode(2, 'number', -1);
            const sqrtChild = new TreeNode('√', 'unary', -1);
            sqrtChild.left = cloneNode(child);
            const denom = new TreeNode('*', 'binary', -1);
            denom.left = two;
            denom.right = sqrtChild;
            return makeDiv(childDeriv, denom);
        }
        if (node.value === '!') return new TreeNode(0, 'number', -1);
        if (node.value === 'd') return childDeriv;
        if (node.value === 'ln') {
            return makeDiv(childDeriv, cloneNode(child));
        }
        return new TreeNode(0, 'number', -1);
    }
    if (node.type === 'binary') {
        const l = node.left, r = node.right;
        const lD = differentiate(l, variable);
        const rD = differentiate(r, variable);
        switch (node.value) {
            case '+': return makeAdd(lD, rD);
            case '-': return makeSub(lD, rD);
            case '*': return makeAdd(makeMul(lD, cloneNode(r)), makeMul(cloneNode(l), rD));
            case '/': {
                const num = makeSub(makeMul(lD, cloneNode(r)), makeMul(cloneNode(l), rD));
                const denom = makeMul(cloneNode(r), cloneNode(r));
                return makeDiv(num, denom);
            }
            case '^': {
                const nMinus1 = makeSub(cloneNode(r), new TreeNode(1, 'number', -1));
                const basePow = makePow(cloneNode(l), nMinus1);
                const term1 = makeMul(makeMul(cloneNode(r), basePow), lD);
                const lnBase = new TreeNode('ln', 'unary', -1);
                lnBase.left = cloneNode(l);
                const term2 = makeMul(makeMul(makePow(cloneNode(l), cloneNode(r)), lnBase), rD);
                return makeAdd(term1, term2);
            }
            default: return new TreeNode(0, 'number', -1);
        }
    }
    return new TreeNode(0, 'number', -1);
}

function resolveDerivatives(node, variable) {
    if (!node) return null;
    if (node.type === 'number' || node.type === 'variable') return cloneNode(node);
    if (node.type === 'unary' && node.value === 'd') {
        const childDeriv = differentiate(node.left, variable);
        return simplify(childDeriv);
    }
    const newNode = new TreeNode(node.value, node.type, -1);
    newNode.left = resolveDerivatives(node.left, variable);
    newNode.right = resolveDerivatives(node.right, variable);
    return newNode;
}

function cloneNode(node) {
    if (!node) return null;
    const n = new TreeNode(node.value, node.type, -1);
    n.left = cloneNode(node.left);
    n.right = cloneNode(node.right);
    return n;
}

function makeAdd(l, r) { const n = new TreeNode('+', 'binary', -1); n.left = l; n.right = r; return n; }
function makeSub(l, r) { const n = new TreeNode('-', 'binary', -1); n.left = l; n.right = r; return n; }
function makeMul(l, r) { const n = new TreeNode('*', 'binary', -1); n.left = l; n.right = r; return n; }
function makeDiv(l, r) { const n = new TreeNode('/', 'binary', -1); n.left = l; n.right = r; return n; }
function makePow(l, r) { const n = new TreeNode('^', 'binary', -1); n.left = l; n.right = r; return n; }

function simplify(node) {
    if (!node) return null;
    if (node.type === 'number' || node.type === 'variable') return node;

    if (node.type === 'unary') {
        node.left = simplify(node.left);
        if (node.value === '√' && node.left.type === 'number') {
            const v = Math.sqrt(node.left.value);
            if (v === Math.floor(v) && v >= 0) return new TreeNode(v, 'number', -1);
        }
        if (node.value === '!' && node.left.type === 'number') {
            const v = factorial(node.left.value);
            if (!isNaN(v) && isFinite(v)) return new TreeNode(v, 'number', -1);
        }
        return node;
    }

    if (node.type === 'binary') {
        node.left = simplify(node.left);
        node.right = simplify(node.right);
        const l = node.left, r = node.right;

        if (l.type === 'number' && r.type === 'number') {
            const v = evaluateNumeric(node);
            if (!isNaN(v) && isFinite(v)) return new TreeNode(v, 'number', -1);
        }

        if (node.value === '+') {
            if (l.type === 'number' && l.value === 0) return r;
            if (r.type === 'number' && r.value === 0) return l;
        }
        if (node.value === '-') {
            if (r.type === 'number' && r.value === 0) return l;
            if (l.type === 'number' && r.type === 'number' && l.value === r.value) return new TreeNode(0, 'number', -1);
        }
        if (node.value === '*') {
            if (l.type === 'number' && l.value === 0) return new TreeNode(0, 'number', -1);
            if (r.type === 'number' && r.value === 0) return new TreeNode(0, 'number', -1);
            if (l.type === 'number' && l.value === 1) return r;
            if (r.type === 'number' && r.value === 1) return l;
        }
        if (node.value === '/') {
            if (l.type === 'number' && l.value === 0) return new TreeNode(0, 'number', -1);
            if (r.type === 'number' && r.value === 1) return l;
        }
        if (node.value === '^') {
            if (r.type === 'number' && r.value === 0) return new TreeNode(1, 'number', -1);
            if (r.type === 'number' && r.value === 1) return l;
            if (l.type === 'number' && l.value === 1) return new TreeNode(1, 'number', -1);
        }
    }
    return node;
}

function calculateResult() {
    if (!tree) { alert('El árbol está vacío'); return; }
    showResult(tree, 'result', 'resultValue');
}

function showResult(root, boxId, valueId) {
    const box = document.getElementById(boxId);
    const val = document.getElementById(valueId);
    box.style.display = 'block';

    const hasD = hasDerivativeNode(root);

    if (!hasVariables(root) && !hasD) {
        const result = evaluateNumeric(root);
        val.textContent = isNaN(result) ? 'Error en el cálculo' : result;
    } else if (!hasVariables(root) && hasD) {
        const resolved = resolveDerivatives(root, 'x');
        const simplifiedResolved = simplify(resolved);
        const result = evaluateNumeric(simplifiedResolved);
        val.textContent = 'd/dx: ' + toString(simplifiedResolved) + ' = ' + (isNaN(result) ? 'Error' : result);
    } else {
        const vars = getVariables(root);
        const expr = toString(root);
        val.textContent = 'Expresión: ' + expr;
    }
}

function showParserResult(root) {
    const box = document.getElementById('parserResult');
    const val = document.getElementById('parserResultValue');
    const derivDiv = document.getElementById('parserDerivative');
    const varInputs = document.getElementById('varInputs');
    box.style.display = 'block';
    derivDiv.innerHTML = '';
    varInputs.innerHTML = '';

    const vars = getVariables(root);
    const expr = toString(root);
    const hasD = hasDerivativeNode(root);

    if (vars.size === 0 && !hasD) {
        const result = evaluateNumeric(root);
        val.textContent = 'Resultado numérico: ' + (isNaN(result) ? 'Error' : result);
    } else if (vars.size === 0 && hasD) {
        const varName = 'x';
        const resolved = resolveDerivatives(root, varName);
        const simplifiedResolved = simplify(resolved);
        const derivExpr = toString(simplifiedResolved);
        const result = evaluateNumeric(simplifiedResolved);
        val.textContent = 'Resultado (d/d' + varName + '): ' + derivExpr + ' = ' + (isNaN(result) ? 'Error' : result);
    } else {
        const varName = Array.from(vars)[0];
        val.textContent = 'Expresión: ' + expr;

        if (hasD) {
            const resolved = resolveDerivatives(root, varName);
            const deriv = differentiate(resolved, varName);
            const simplifiedDeriv = simplify(deriv);
            const derivExpr = toString(simplifiedDeriv);
            derivDiv.innerHTML = '<strong>Derivada d/d' + varName + ':</strong> ' + derivExpr;
        }

        const varArr = Array.from(vars);
        varArr.forEach(v => {
            const label = document.createElement('label');
            label.textContent = v + ' = ';
            const input = document.createElement('input');
            input.type = 'number';
            input.id = 'var_' + v;
            input.value = '1';
            input.step = 'any';
            const btn = document.createElement('button');
            btn.className = 'btn-primary';
            btn.textContent = 'Evaluar';
            btn.onclick = function() {
                const varValues = {};
                varArr.forEach(vv => {
                    const el = document.getElementById('var_' + vv);
                    if (el) varValues[vv] = parseFloat(el.value);
                });

                let evalTree;
                if (hasD) {
                    const resolved = resolveDerivatives(root, varName);
                    evalTree = substitute(resolved, varValues);
                } else {
                    evalTree = substitute(root, varValues);
                }
                const simplified = simplify(evalTree);
                const result = evaluateNumeric(simplified);
                val.textContent = 'Expresión: ' + expr + ' → Con ' + varArr.map(v => v + '=' + varValues[v]).join(', ') + ' = ' + (isNaN(result) ? toString(simplified) : result);
            };
            varInputs.appendChild(label);
            varInputs.appendChild(input);
            varInputs.appendChild(btn);
        });

        if (hasD && vars.size > 0) {
            const btnDeriv = document.createElement('button');
            btnDeriv.className = 'btn-secondary';
            btnDeriv.textContent = 'Evaluar derivada';
            btnDeriv.style.marginTop = '10px';
            btnDeriv.onclick = function() {
                const varValues = {};
                varArr.forEach(vv => {
                    const el = document.getElementById('var_' + vv);
                    if (el) varValues[vv] = parseFloat(el.value);
                });
                const resolved = resolveDerivatives(root, varName);
                const deriv = differentiate(resolved, varName);
                const simplifiedDeriv = simplify(deriv);
                const subDeriv = substitute(simplifiedDeriv, varValues);
                const simpDeriv = simplify(subDeriv);
                const r = evaluateNumeric(simpDeriv);
                const derivExpr = toString(simplifiedDeriv);
                derivDiv.innerHTML = '<strong>Derivada d/d' + varName + ':</strong> ' + derivExpr + ' = ' + (isNaN(r) ? toString(simpDeriv) : r);
            };
            varInputs.appendChild(btnDeriv);
        }
    }
}

function hasDerivativeNode(node) {
    if (!node) return false;
    if (node.type === 'unary' && node.value === 'd') return true;
    return hasDerivativeNode(node.left) || hasDerivativeNode(node.right);
}

function tokenizeExpression(expr) {
    const tokens = [];
    let i = 0;
    const chars = expr.trim();

    while (i < chars.length) {
        if (chars[i] === ' ' || chars[i] === '\t') { i++; continue; }

        const isOp = ['+', '-', '*', '/', '^', '√', '!', 'd', '(', ')'].includes(chars[i]);
        const isNum = chars[i] >= '0' && chars[i] <= '9' || chars[i] === '.';
        const isVar = (chars[i] >= 'a' && chars[i] <= 'z') || (chars[i] >= 'A' && chars[i] <= 'Z');

        if (isOp) {
            tokens.push(chars[i]);
            i++;
        } else if (isNum) {
            let num = '';
            while (i < chars.length && ((chars[i] >= '0' && chars[i] <= '9') || chars[i] === '.')) {
                num += chars[i];
                i++;
            }
            if (i < chars.length && isVar) {
                let vname = '';
                while (i < chars.length && isVarChar(chars[i])) {
                    vname += chars[i];
                    i++;
                }
                tokens.push(num);
                tokens.push('*');
                tokens.push(vname);
            } else {
                tokens.push(num);
            }
        } else if (isVar) {
            let vname = '';
            while (i < chars.length && isVarChar(chars[i])) {
                vname += chars[i];
                i++;
            }
            if (i < chars.length && (chars[i] >= '0' && chars[i] <= '9')) {
                let num = '';
                while (i < chars.length && ((chars[i] >= '0' && chars[i] <= '9') || chars[i] === '.')) {
                    num += chars[i];
                    i++;
                }
                tokens.push(vname);
                tokens.push('*');
                tokens.push(num);
            } else {
                tokens.push(vname);
            }
        } else {
            i++;
        }
    }
    return tokens;
}

function isVarChar(c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
}

function isVariableToken(token) {
    if (['+', '-', '*', '/', '^', '√', '!', 'd', '(', ')'].includes(token)) return false;
    const num = parseFloat(token);
    if (!isNaN(num) && String(num) === token) return false;
    return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(token);
}

function parseExpression() {
    const notation = document.getElementById('notationType').value;
    const expression = document.getElementById('expressionInput').value.trim();
    if (!expression) { alert('Por favor ingrese una expresión'); return; }

    const tokens = tokenizeExpression(expression);

    try {
        nodeIdCounter = 0;
        let result;
        if (notation === 'post') result = parsePostOrder(tokens);
        else if (notation === 'pre') result = parsePreOrder(tokens);
        else result = parseInOrder(tokens);

        parsedTree = result.tree;
        renderTree(parsedTree, 'parsedTreeDisplay');
        updateTraversals(parsedTree, 'parsedPreorder', 'parsedInorder', 'parsedPostorder');
        showParserResult(parsedTree);
    } catch (e) {
        alert('Error al parsear la expresión: ' + e.message);
    }
}

function makeNode(token) {
    const binaryOps = ['+', '-', '*', '/', '^'];
    const unaryOps = ['√', '!', 'd'];

    if (binaryOps.includes(token)) return new TreeNode(token, 'binary', nodeIdCounter++);
    if (unaryOps.includes(token)) return new TreeNode(token, 'unary', nodeIdCounter++);

    const num = parseFloat(token);
    if (!isNaN(num) && String(num) === token) return new TreeNode(num, 'number', nodeIdCounter++);

    if (isVariableToken(token)) return new TreeNode(token, 'variable', nodeIdCounter++);

    throw new Error('Token inválido: ' + token);
}

function parsePostOrder(tokens) {
    const stack = [];
    const binaryOps = ['+', '-', '*', '/', '^'];
    const unaryOps = ['√', '!', 'd'];

    for (let token of tokens) {
        if (binaryOps.includes(token)) {
            if (stack.length < 2) throw new Error('Expresión inválida: operador ' + token + ' sin operandos suficientes');
            const right = stack.pop();
            const left = stack.pop();
            const node = new TreeNode(token, 'binary', nodeIdCounter++);
            node.left = left;
            node.right = right;
            stack.push(node);
        } else if (unaryOps.includes(token)) {
            if (stack.length < 1) throw new Error('Expresión inválida: operador ' + token + ' sin operando');
            const child = stack.pop();
            const node = new TreeNode(token, 'unary', nodeIdCounter++);
            node.left = child;
            stack.push(node);
        } else {
            stack.push(makeNode(token));
        }
    }

    if (stack.length !== 1) throw new Error('Expresión inválida');
    return { tree: stack[0] };
}

function parsePreOrder(tokens) {
    let index = 0;
    const binaryOps = ['+', '-', '*', '/', '^'];
    const unaryOps = ['√', '!', 'd'];

    function parse() {
        if (index >= tokens.length) throw new Error('Expresión inválida: tokens insuficientes');
        const token = tokens[index++];

        if (binaryOps.includes(token)) {
            const node = new TreeNode(token, 'binary', nodeIdCounter++);
            node.left = parse();
            node.right = parse();
            return node;
        } else if (unaryOps.includes(token)) {
            const node = new TreeNode(token, 'unary', nodeIdCounter++);
            node.left = parse();
            return node;
        } else {
            return makeNode(token);
        }
    }

    const tree = parse();
    if (index !== tokens.length) throw new Error('Expresión inválida: tokens sobrantes');
    return { tree };
}

function parseInOrder(tokens) {
    let index = 0;
    const binaryOps = ['+', '-', '*', '/', '^'];
    const unaryOps = ['√', '!', 'd'];

    function parse() {
        if (index >= tokens.length) throw new Error('Expresión inválida');
        let token = tokens[index++];

        if (unaryOps.includes(token)) {
            const node = new TreeNode(token, 'unary', nodeIdCounter++);
            node.left = parse();
            return node;
        } else {
            const left = makeNode(token);
            if (index >= tokens.length) return left;
            token = tokens[index++];
            if (binaryOps.includes(token)) {
                const node = new TreeNode(token, 'binary', nodeIdCounter++);
                node.left = left;
                node.right = parse();
                return node;
            } else {
                index--;
                return left;
            }
        }
    }

    const tree = parse();
    return { tree };
}

function loadExample() {
    document.getElementById('notationType').value = 'post';
    document.getElementById('expressionInput').value = 'x 2 ^ d 1 - √ ! 3 * 2 / 2 ^';
    parseExpression();
}

renderTree(null, 'treeDisplay');
renderTree(null, 'parsedTreeDisplay');
