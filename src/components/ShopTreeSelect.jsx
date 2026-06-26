/**
 * Dropdown cây đơn vị / NPP (DMS.PKG_TEST.tree_shop_list).
 * Chọn 1 node bất kỳ (vùng hoặc NPP) → onChange({ shopCode, label, descendantCodes }).
 *   - shopCode: truyền vào p5 của get_tongquan_ds (backend gom được cả cấp vùng).
 *   - descendantCodes: Set các shopCode NPP lá thuộc node — lọc cơ cấu ngành hàng client-side.
 * Chọn "Tất cả" → onChange(null).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Building2, X } from 'lucide-react';
import { getTreeShopList } from '../services/api.js';

/** Gom shopCode của mọi node lá (không có con) nằm dưới nodeId (gồm cả chính nó nếu là lá) */
function collectDescendantLeafCodes(nodeId, childrenByParent, nodeById) {
  const result = new Set();
  const walk = (id) => {
    const children = childrenByParent.get(id) || [];
    if (children.length === 0) {
      const node = nodeById.get(id);
      if (node?.shopCode) result.add(node.shopCode);
      return;
    }
    children.forEach((c) => walk(c.shopId));
  };
  walk(nodeId);
  return result;
}

function TreeNode({ node, childrenByParent, nodeById, expanded, onToggle, onPick, selectedId, depth }) {
  const children = childrenByParent.get(node.shopId) || [];
  const hasChildren = children.length > 0;
  const isOpen = expanded.has(node.shopId);
  const isSelected = selectedId === node.shopId;

  return (
    <div>
      <div
        className={`flex items-center gap-1 rounded-md px-1.5 py-1 cursor-pointer hover:bg-indigo-50 ${
          isSelected ? 'bg-indigo-100 text-indigo-800 font-semibold' : 'text-slate-700'
        }`}
        style={{ paddingLeft: `${depth * 14 + 4}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggle(node.shopId);
            }}
            className="shrink-0 text-slate-400 hover:text-slate-600"
            aria-label={isOpen ? 'Thu gọn' : 'Mở rộng'}
          >
            {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        <span
          className={`flex-1 text-xs truncate ${hasChildren ? 'font-bold text-slate-800' : ''}`}
          onClick={() => onPick(node)}
          title={node.label}
        >
          {node.label}
        </span>
      </div>
      {hasChildren && isOpen && (
        <div>
          {children.map((c) => (
            <TreeNode
              key={c.shopId}
              node={c}
              childrenByParent={childrenByParent}
              nodeById={nodeById}
              expanded={expanded}
              onToggle={onToggle}
              onPick={onPick}
              selectedId={selectedId}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ShopTreeSelect({ value, onChange, onNodesLoaded }) {
  const [nodes, setNodes] = useState([]);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(() => new Set());
  const [error, setError] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    let cancelled = false;
    getTreeShopList()
      .then((list) => {
        if (cancelled) return;
        const arr = Array.isArray(list) ? list : [];
        setNodes(arr);
        onNodesLoaded?.(arr);
      })
      .catch(() => {
        if (!cancelled) setError('Không tải được danh sách đơn vị.');
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const { nodeById, roots } = useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.shopId, n]));
    const rootList = nodes.filter((n) => !n.parentShopId || !byId.has(n.parentShopId));
    return { nodeById: byId, roots: rootList };
  }, [nodes]);

  // Map con theo shopId cha (parentShopId của con === shopId của cha)
  const childrenByShopId = useMemo(() => {
    const m = new Map();
    nodes.forEach((n) => {
      if (!n.parentShopId) return;
      if (!m.has(n.parentShopId)) m.set(n.parentShopId, []);
      m.get(n.parentShopId).push(n);
    });
    return m;
  }, [nodes]);

  const toggle = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const pick = (node) => {
    const descendantCodes = collectDescendantLeafCodes(node.shopId, childrenByShopId, nodeById);
    onChange({ shopId: node.shopId, shopCode: node.shopCode, label: node.label, descendantCodes });
    setOpen(false);
  };

  const clearAll = () => {
    onChange(null);
    setOpen(false);
  };

  const selectedLabel = value?.label || 'Tất cả đơn vị';

  return (
    <div ref={ref} className="relative">
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1">
          <Building2 className="w-3.5 h-3.5" /> Đơn vị
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center justify-between gap-2 min-w-[220px] text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 shadow-sm hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        >
          <span className="truncate max-w-[260px]">{selectedLabel}</span>
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
        {value && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs text-indigo-600 hover:text-indigo-800 underline inline-flex items-center gap-0.5"
          >
            <X className="w-3 h-3" /> Bỏ lọc
          </button>
        )}
      </div>

      {open && (
        <div className="absolute z-50 mt-1 w-[340px] max-h-[360px] overflow-auto rounded-xl border border-slate-200 bg-white shadow-xl p-2">
          {error ? (
            <p className="text-xs text-rose-600 p-2">{error}</p>
          ) : nodes.length === 0 ? (
            <p className="text-xs text-slate-400 p-2">Đang tải…</p>
          ) : (
            <>
              <button
                type="button"
                onClick={clearAll}
                className={`w-full text-left text-xs rounded-md px-2 py-1.5 mb-1 hover:bg-indigo-50 ${
                  !value ? 'bg-indigo-100 text-indigo-800 font-semibold' : 'text-slate-700'
                }`}
              >
                Tất cả đơn vị
              </button>
              {roots.map((r) => (
                <TreeNode
                  key={r.shopId}
                  node={r}
                  childrenByParent={childrenByShopId}
                  nodeById={nodeById}
                  expanded={expanded}
                  onToggle={toggle}
                  onPick={pick}
                  selectedId={value?.shopId}
                  depth={0}
                />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
