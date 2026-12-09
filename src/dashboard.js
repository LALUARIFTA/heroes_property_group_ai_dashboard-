import '@fontsource-variable/inter';
import './styles/dashboard.css';
import { getDefaultData } from './data/demo.js';
import { refreshIcons } from './ui/icons.js';

/* =========================================================================
   1. BULLETPROOF IMAGE FALLBACK & HELPERS
========================================================================= */
function imgFallback(img, initials = 'H') {
  img.onerror = null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#059669"/><stop offset="100%" stop-color="#064E3B"/></linearGradient></defs>
    <rect width="80" height="80" fill="url(#g)"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FEF3C7" font-family="Inter,sans-serif" font-weight="600" font-size="28">${initials}</text>
  </svg>`;
  img.src = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function uid(prefix = 'id') {
  return prefix + '_' + Math.random().toString(36).slice(2, 9);
}

const STORAGE_KEY = 'heroes_dashboard_v1';

let DB = loadDB();
let currentRoute = 'today'; // today, approvals, cases, leasing, maintenance, properties, owners, agents, settings, property:<id>
let propertiesViewMode = 'grid'; // 'grid' or 'table'

// Table UI state per view key
const tableStates = {};
function getTableState(key) {
  if (!tableStates[key]) {
    tableStates[key] = {
      search: '',
      filter: 'All',
      sortCol: null,
      sortDir: 'asc',
      page: 1,
      perPage: 5,
      selected: new Set()
    };
  }
  return tableStates[key];
}

function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Storage read failed, using defaults', e);
  }
  const seeded = getDefaultData();
  saveDB(seeded);
  return seeded;
}

function saveDB(data = DB) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Storage write failed', e);
  }
}

/* =========================================================================
   3. DYNAMIC KPI CALCULATIONS (LIVE SYNC)
========================================================================= */
function getLiveMetrics() {
  const pendingApprovals = DB.approvals.filter(a => a.status === 'Pending');
  const openMaintenance = DB.maintenance.filter(m => m.status !== 'Completed');

  // Portfolio occupancy
  const totalDoors = DB.properties.reduce((s, p) => s + Number(p.doors || 0), 0);
  const totalOccupied = DB.properties.reduce((s, p) => s + Number(p.occupied || 0), 0);
  const totalOnNotice = DB.properties.reduce((s, p) => s + Number(p.onNotice || 0), 0);
  const totalVacant = Math.max(0, totalDoors - totalOccupied - totalOnNotice);
  const occupancyPct = totalDoors > 0 ? Math.round((totalOccupied / totalDoors) * 100) : 0;

  // Maintenance SLA
  const base = DB.maintenanceBaseline || { onTime: 38, atRisk: 2, late: 2 };
  const onTime = base.onTime + DB.maintenance.filter(m => m.sla === 'On time').length;
  const atRisk = base.atRisk + DB.maintenance.filter(m => m.sla === 'At risk').length;
  const late = base.late + DB.maintenance.filter(m => m.sla === 'Late').length;
  const slaTotal = onTime + atRisk + late;
  const slaPct = slaTotal > 0 ? Math.round((onTime / slaTotal) * 100) : 0;

  // Active agents
  const activeAgents = DB.agents.filter(a => a.active).length;

  return {
    pendingApprovalsCount: pendingApprovals.length,
    openMaintenanceCount: openMaintenance.length,
    totalDoors,
    totalOccupied,
    totalOnNotice,
    totalVacant,
    occupancyPct,
    onTime,
    atRisk,
    late,
    slaTotal,
    slaPct,
    activeAgents
  };
}

/* =========================================================================
   4. SIDEBAR & NAVIGATION RENDERER
========================================================================= */
function renderSidebar() {
  const m = getLiveMetrics();

  document.getElementById('sidebar-brand-name').textContent = DB.settings.brandName || 'Heroes';
  document.getElementById('sidebar-brand-sub').textContent = DB.settings.brandSub || 'Heroes Property Group';
  document.getElementById('sidebar-agents-count').textContent = `${m.activeAgents} agent${m.activeAgents === 1 ? '' : 's'} running`;

  const workspaceItems = [
    { id: 'today', label: 'Today', icon: 'layout-grid' },
    { id: 'approvals', label: 'Approvals', icon: 'check-circle-2', badge: m.pendingApprovalsCount, badgeStyle: 'bg-white text-emerald-950 font-bold' },
    { id: 'cases', label: 'Cases', icon: 'briefcase' },
    { id: 'leasing', label: 'Leasing', icon: 'key-round' },
    { id: 'maintenance', label: 'Maintenance', icon: 'wrench', badge: m.openMaintenanceCount, badgeStyle: 'bg-amber-400 text-amber-950 font-bold' },
    { id: 'properties', label: 'Properties', icon: 'building-2' },
    { id: 'owners', label: 'Owners', icon: 'users' },
  ];

  const configureItems = [
    { id: 'agents', label: 'Agents and policies', icon: 'sparkles' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const renderNavBtn = (item) => {
    const active = currentRoute === item.id;
    return `
      <button onclick="navigateTo('${item.id}')" class="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all ${
        active
          ? 'bg-white/15 text-white font-medium shadow-xs'
          : 'text-emerald-100/75 hover:bg-white/[0.07] hover:text-white'
      }">
        <span class="flex items-center gap-2.5 min-w-0">
          <i data-lucide="${item.icon}" class="w-4 h-4 shrink-0 ${active ? 'text-emerald-300' : 'text-emerald-200/60'}"></i>
          <span class="truncate">${item.label}</span>
        </span>
        ${item.badge !== undefined && item.badge > 0 ? `<span class="min-w-[20px] h-[19px] px-1.5 rounded-full text-[11px] flex items-center justify-center ${item.badgeStyle}">${item.badge}</span>` : ''}
      </button>
    `;
  };

  document.getElementById('nav-workspace').innerHTML = workspaceItems.map(renderNavBtn).join('');
  document.getElementById('nav-configure').innerHTML = configureItems.map(renderNavBtn).join('');

  // Pinned properties
  const pinnedProps = DB.properties.filter(p => p.pinned).slice(0, 4);
  document.getElementById('nav-pinned').innerHTML = pinnedProps.map(p => {
    const active = currentRoute === `property:${p.id}`;
    return `
      <button onclick="navigateTo('property:${p.id}')" class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12.5px] transition-all ${
        active ? 'bg-white/15 text-white font-medium' : 'text-emerald-100/75 hover:bg-white/[0.07] hover:text-white'
      }">
        <span class="flex items-center gap-2.5 min-w-0">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" onerror="imgFallback(this,'${escapeHtml(p.name[0])}')" class="w-[22px] h-[22px] rounded-md object-cover shrink-0 ring-1 ring-white/15" />
          <span class="truncate">${escapeHtml(p.name)}</span>
        </span>
        <span class="text-[11px] text-emerald-200/55 font-medium pl-2">${p.doors}</span>
      </button>
    `;
  }).join('');

  // Notifications badge
  const unreadCount = DB.notifications.filter(n => n.unread).length;
  const badgeEl = document.getElementById('notif-badge');
  badgeEl.textContent = unreadCount;
  badgeEl.classList.toggle('hidden', unreadCount === 0);

  renderNotificationsList();
}

function navigateTo(route) {
  currentRoute = route;
  toggleMobileSidebar(false);
  renderSidebar();
  renderCurrentView();
  document.getElementById('workspace-scroll').scrollTo({ top: 0 });
  refreshIcons();
}

function toggleMobileSidebar(open) {
  const sb = document.getElementById('app-sidebar');
  const bd = document.getElementById('mobile-backdrop');
  document.getElementById('mobile-menu-button').setAttribute('aria-expanded', String(open));
  if (open) {
    sb.classList.remove('-translate-x-full');
    bd.classList.remove('hidden');
  } else {
    sb.classList.add('-translate-x-full');
    bd.classList.add('hidden');
  }
}

/* =========================================================================
   5. NOTIFICATIONS & PROFILE POPOVER
========================================================================= */
function toggleNotifications(e) {
  e.stopPropagation();
  document.getElementById('notif-dropdown').classList.toggle('hidden');
  document.getElementById('profile-popover').classList.add('hidden');
}

function renderNotificationsList() {
  const list = document.getElementById('notif-list');
  if (!DB.notifications.length) {
    list.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">No notifications</div>`;
    return;
  }
  list.innerHTML = DB.notifications.map(n => `
    <div onclick="openNotification('${n.id}')" class="px-4 py-3 hover:bg-emerald-50/50 cursor-pointer transition-colors flex items-start gap-2.5 ${n.unread ? 'bg-emerald-50/30' : ''}">
      <span class="w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.unread ? 'bg-emerald-500' : 'bg-slate-200'}"></span>
      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold text-slate-800">${escapeHtml(n.title)}</div>
        <div class="text-[11.5px] text-slate-500 mt-0.5 leading-snug">${escapeHtml(n.desc)}</div>
        <div class="text-[10.5px] text-slate-400 mt-1">${escapeHtml(n.time)}</div>
      </div>
    </div>
  `).join('');
}

function openNotification(id) {
  const n = DB.notifications.find(x => x.id === id);
  if (n) {
    n.unread = false;
    saveDB();
    document.getElementById('notif-dropdown').classList.add('hidden');
    navigateTo(n.target || 'today');
  }
}

function markAllNotificationsRead() {
  DB.notifications.forEach(n => n.unread = false);
  saveDB();
  renderSidebar();
  showToast('All notifications marked as read', 'success');
}

function toggleProfilePopover(e) {
  if (e) e.stopPropagation();
  document.getElementById('profile-popover').classList.toggle('hidden');
  document.getElementById('notif-dropdown').classList.add('hidden');
}

document.addEventListener('click', (e) => {
  const nd = document.getElementById('notif-dropdown');
  const pp = document.getElementById('profile-popover');
  if (!nd.contains(e.target)) nd.classList.add('hidden');
  if (!pp.contains(e.target)) pp.classList.add('hidden');
});

/* =========================================================================
   6. VIEW ROUTER
========================================================================= */
function renderCurrentView() {
  const eyebrow = document.getElementById('topbar-eyebrow');
  const title = document.getElementById('topbar-title');
  const container = document.getElementById('app-view');

  if (currentRoute === 'today') {
    eyebrow.textContent = 'WEDNESDAY · OCTOBER 14';
    title.textContent = 'Good morning, Dana';
    container.innerHTML = renderTodayView();
    initTodayChartsAndCounters();
  } else if (currentRoute === 'approvals') {
    eyebrow.textContent = 'WORKSPACE · DECISION QUEUE';
    title.textContent = 'Approvals';
    container.innerHTML = renderApprovalsView();
  } else if (currentRoute === 'cases') {
    eyebrow.textContent = 'WORKSPACE · OPERATIONS';
    title.textContent = 'Cases';
    container.innerHTML = renderCasesView();
  } else if (currentRoute === 'leasing') {
    eyebrow.textContent = 'WORKSPACE · PIPELINE';
    title.textContent = 'Leasing';
    container.innerHTML = renderLeasingView();
  } else if (currentRoute === 'maintenance') {
    eyebrow.textContent = 'WORKSPACE · WORK ORDERS';
    title.textContent = 'Maintenance';
    container.innerHTML = renderMaintenanceView();
  } else if (currentRoute === 'properties') {
    eyebrow.textContent = 'WORKSPACE · PORTFOLIO';
    title.textContent = 'Properties';
    container.innerHTML = renderPropertiesView();
  } else if (currentRoute === 'owners') {
    eyebrow.textContent = 'WORKSPACE · PARTNERS';
    title.textContent = 'Owners';
    container.innerHTML = renderOwnersView();
  } else if (currentRoute === 'agents') {
    eyebrow.textContent = 'CONFIGURE · AUTOMATION';
    title.textContent = 'Agents and policies';
    container.innerHTML = renderAgentsView();
  } else if (currentRoute === 'settings') {
    eyebrow.textContent = 'CONFIGURE · WORKSPACE';
    title.textContent = 'Settings';
    container.innerHTML = renderSettingsView();
  } else if (currentRoute.startsWith('property:')) {
    const propId = currentRoute.split(':')[1];
    const prop = DB.properties.find(p => p.id === propId) || DB.properties[0];
    eyebrow.textContent = `PINNED PROPERTY · ${prop.address.toUpperCase()}`;
    title.textContent = prop.name;
    container.innerHTML = renderPinnedPropertyView(prop);
  }

  refreshIcons();
}

/* =========================================================================
   7. MAIN "TODAY" VIEW (1:1 VISUAL CLONE + BELOW-THE-FOLD LIVE TABLE)
========================================================================= */
function renderTodayView() {
  const m = getLiveMetrics();
  const pending = DB.approvals.filter(a => a.status === 'Pending');
  const top5 = pending.slice(0, 5);

  const needBeforeNoon = Math.min(3, pending.length);

  const tagBadgeClass = (type) => {
    if (type === 'emerald') return 'bg-emerald-50 text-emerald-700 border border-emerald-200/70';
    if (type === 'yellow') return 'bg-amber-50 text-amber-800 border border-amber-200/80';
    return 'bg-amber-50 text-amber-700 border border-amber-200/80';
  };

  const dotColor = (type) => {
    if (type === 'emerald') return 'bg-emerald-500';
    return 'bg-amber-500';
  };

  return `
    <!-- 1. OVERNIGHT BRIEFING HERO BANNER -->
    <section class="briefing-banner rounded-[20px] p-5 sm:p-6 text-white relative overflow-hidden shadow-md animate-enter stagger-1">
      <div class="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-emerald-100/85">
        <span class="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center">
          <span class="w-1.5 h-1.5 rounded-full bg-amber-300"></span>
        </span>
        OVERNIGHT BRIEFING · 7:00 AM
      </div>
      <h2 class="text-lg sm:text-[23px] font-semibold tracking-tight mt-2 text-white">
        14 things handled overnight. <span class="text-amber-200">${needBeforeNoon} need you before noon.</span>
      </h2>

      <!-- 3 Horizontal Frosted Dark Glass Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mt-5">
        <div onclick="openEntityDetail('cases', 'case_1047')" class="bg-black/25 hover:bg-black/35 backdrop-blur-md border border-white/15 rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer transition-all group">
          <div class="flex items-center gap-3 min-w-0">
            <img src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=120&q=80" alt="HVAC" onerror="imgFallback(this,'R')" class="w-9 h-9 rounded-full object-cover ring-2 ring-white/20 shrink-0" />
            <div class="min-w-0">
              <div class="text-[12.5px] font-medium text-white truncate">HVAC is on the way to Riverside, Unit 4</div>
              <div class="text-[11px] text-emerald-100/75 truncate">Northside arrives at 9:00 AM · case #1047</div>
            </div>
          </div>
          <i data-lucide="chevron-right" class="w-4 h-4 text-white/60 group-hover:translate-x-0.5 transition-transform shrink-0"></i>
        </div>

        <div onclick="openEntityDetail('approvals', 'apr_2')" class="bg-black/25 hover:bg-black/35 backdrop-blur-md border border-white/15 rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer transition-all group">
          <div class="flex items-center gap-3 min-w-0">
            <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80" alt="Maya Chen" onerror="imgFallback(this,'MC')" class="w-9 h-9 rounded-full object-cover ring-2 ring-white/20 shrink-0" />
            <div class="min-w-0">
              <div class="text-[12.5px] font-medium text-white truncate">Maya Chen wants a Saturday tour</div>
              <div class="text-[11px] text-emerald-100/75 truncate">Reply is drafted and waiting on you</div>
            </div>
          </div>
          <i data-lucide="chevron-right" class="w-4 h-4 text-white/60 group-hover:translate-x-0.5 transition-transform shrink-0"></i>
        </div>

        <div onclick="openEntityDetail('owners', 'own_1')" class="bg-black/25 hover:bg-black/35 backdrop-blur-md border border-white/15 rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer transition-all group">
          <div class="flex items-center gap-3 min-w-0">
            <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80" alt="Robert Hale" onerror="imgFallback(this,'RH')" class="w-9 h-9 rounded-full object-cover ring-2 ring-white/20 shrink-0" />
            <div class="min-w-0">
              <div class="text-[12.5px] font-medium text-white truncate">Robert opened the $640 request</div>
              <div class="text-[11px] text-emerald-100/75 truncate">Opened 9:02 AM · reminder set for 12:41 PM</div>
            </div>
          </div>
          <i data-lucide="chevron-right" class="w-4 h-4 text-white/60 group-hover:translate-x-0.5 transition-transform shrink-0"></i>
        </div>
      </div>
    </section>

    <!-- 2. MIDDLE ASYMMETRIC 2-COLUMN GRID -->
    <section class="grid grid-cols-1 xl:grid-cols-12 gap-5 mt-5 animate-enter stagger-2">

      <!-- LEFT (8 cols): Needs your decision -->
      <div class="xl:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col">
        <div class="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-[15.5px] font-semibold text-slate-900">Needs your decision</h3>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">${pending.length}</span>
            </div>
            <p class="text-[12px] text-slate-400 mt-0.5">Sorted by urgency. Nothing is sent until you approve.</p>
          </div>
          <button onclick="navigateTo('approvals')" class="text-[12.5px] font-medium text-emerald-700 hover:text-emerald-800 flex items-center gap-0.5 shrink-0">
            View all ${pending.length} <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
          </button>
        </div>

        <div class="divide-y divide-slate-100 flex-1 mt-1">
          ${top5.length === 0 ? `
            <div class="py-12 text-center">
              <div class="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2.5">
                <i data-lucide="check-check" class="w-5 h-5"></i>
              </div>
              <div class="text-sm font-semibold text-slate-800">All caught up!</div>
              <p class="text-xs text-slate-400 mt-1">No pending items require your decision right now.</p>
            </div>
          ` : top5.map(item => `
            <div onclick="openEntityDetail('approvals', '${item.id}')" class="py-3 px-2 -mx-2 rounded-xl hover:bg-slate-50/90 transition-all flex items-center justify-between gap-3 cursor-pointer group">
              <div class="flex items-center gap-3 min-w-0">
                <img src="${escapeHtml(item.avatar)}" alt="${escapeHtml(item.title)}" onerror="imgFallback(this,'A')" class="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200 shrink-0" />
                <div class="min-w-0">
                  <div class="text-[13.5px] font-semibold text-slate-800 group-hover:text-emerald-800 transition-colors break-words sm:truncate">${escapeHtml(item.title)}</div>
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5 text-[11.5px] text-slate-500">
                    <span class="truncate">${escapeHtml(item.agent)} · ${escapeHtml(item.location)}</span>
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium ${tagBadgeClass(item.tagType)}">
                      <span class="w-1.5 h-1.5 rounded-full ${dotColor(item.tagType)}"></span>
                      ${escapeHtml(item.tag)}
                    </span>
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-3 shrink-0">
                <span class="hidden sm:inline text-[11.5px] text-slate-400 font-medium">${escapeHtml(item.timeAgo)}</span>
                ${item.actionLabel === 'Approve' ? `
                  <button onclick="event.stopPropagation(); quickApproveItem('${item.id}')" class="px-4 py-1.5 rounded-full text-[12px] font-semibold bg-[#059669] hover:bg-[#047857] text-white shadow-xs transition-all active:scale-95">
                    Approve
                  </button>
                ` : `
                  <button onclick="event.stopPropagation(); openEntityDetail('approvals', '${item.id}')" class="px-4 py-1.5 rounded-full text-[12px] font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs transition-all active:scale-95">
                    Review
                  </button>
                `}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- RIGHT (4 cols): Today Visits + Portfolio Pulse -->
      <div class="xl:col-span-4 flex flex-col gap-5">
        <!-- Card A: Today Visits -->
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-[15px] font-semibold text-slate-900">Today</h3>
            <span class="text-[11.5px] text-slate-400 font-medium">3 visits · Oct 14</span>
          </div>
          <div class="space-y-3.5">
            <div onclick="openEntityDetail('maintenance', 'mnt_1')" class="flex items-center gap-3 p-1.5 -mx-1.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
              <div class="w-16 shrink-0 text-[11.5px] font-semibold text-slate-500">9:00 AM</div>
              <span class="w-2 h-2 rounded-full bg-[#059669] shrink-0"></span>
              <img src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=100&q=80" alt="HVAC" onerror="imgFallback(this,'N')" class="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200" />
              <div class="min-w-0">
                <div class="text-[12.5px] font-semibold text-slate-800 truncate">Northside HVAC visit</div>
                <div class="text-[11px] text-slate-400 truncate">Riverside Commons, Unit 4</div>
              </div>
            </div>

            <div onclick="openEntityDetail('leasing', 'ls_2')" class="flex items-center gap-3 p-1.5 -mx-1.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
              <div class="w-16 shrink-0 text-[11.5px] font-semibold text-slate-500">10:30 AM</div>
              <span class="w-2 h-2 rounded-full bg-[#0D9488] shrink-0"></span>
              <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80" alt="Ava Thompson" onerror="imgFallback(this,'AT')" class="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200" />
              <div class="min-w-0">
                <div class="text-[12.5px] font-semibold text-slate-800 truncate">Tour with Ava Thompson</div>
                <div class="text-[11px] text-slate-400 truncate">1120 Oak St, Unit 2A</div>
              </div>
            </div>

            <div onclick="openEntityDetail('leasing', 'ls_3')" class="flex items-center gap-3 p-1.5 -mx-1.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
              <div class="w-16 shrink-0 text-[11.5px] font-semibold text-slate-500">3:00 PM</div>
              <span class="w-2 h-2 rounded-full bg-[#F59E0B] shrink-0"></span>
              <img src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=100&q=80" alt="Amara Okafor" onerror="imgFallback(this,'AO')" class="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200" />
              <div class="min-w-0">
                <div class="text-[12.5px] font-semibold text-slate-800 truncate">Amara Okafor signs her lease</div>
                <div class="text-[11px] text-slate-400 truncate">Riverside Commons, Unit 9</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Card B: Portfolio pulse -->
        <div onclick="navigateTo('properties')" class="bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-card-hover p-5 cursor-pointer transition-all">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-[15px] font-semibold text-slate-900">Portfolio pulse</h3>
            <span class="text-[11px] text-slate-400 font-medium">Demo portfolio</span>
          </div>
          <div class="flex items-center gap-5">
            <!-- Animated SVG Donut -->
            <div class="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg class="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="38" fill="none" stroke="#E2E8F0" stroke-width="10" />
                <circle id="occ-donut-ring" class="donut-segment" cx="50" cy="50" r="38" fill="none" stroke="url(#emeraldGrad)" stroke-width="10" stroke-linecap="round"
                  stroke-dasharray="238.76" stroke-dashoffset="238.76" />
                <defs>
                  <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#10B981" />
                    <stop offset="100%" stop-color="#059669" />
                  </linearGradient>
                </defs>
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center">
                <span class="text-[20px] font-bold text-slate-900 leading-none count-up" data-target="${m.occupancyPct}" data-suffix="%">${m.occupancyPct}%</span>
                <span class="text-[10px] text-slate-400 font-medium mt-0.5">occupied</span>
              </div>
            </div>

            <div class="flex-1 min-w-0">
              <div class="text-[12px] font-medium text-slate-500 mb-2.5">Occupancy · <span class="text-slate-700 font-semibold">${m.totalDoors} doors</span></div>
              <div class="space-y-1.5 text-[12px]">
                <div class="flex items-center justify-between">
                  <span class="flex items-center gap-2 text-slate-600"><span class="w-2 h-2 rounded-full bg-emerald-600"></span>Occupied</span>
                  <span class="font-semibold text-slate-900">${m.totalOccupied}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="flex items-center gap-2 text-slate-600"><span class="w-2 h-2 rounded-full bg-amber-500"></span>On notice</span>
                  <span class="font-semibold text-slate-900">${m.totalOnNotice}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="flex items-center gap-2 text-slate-600"><span class="w-2 h-2 rounded-full bg-slate-300"></span>Vacant</span>
                  <span class="font-semibold text-slate-900">${m.totalVacant}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. BOTTOM 3-COLUMN ANALYTICS ROW -->
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5 animate-enter stagger-3">

      <!-- Card 1 (5 cols): Agent work · last 7 days -->
      <div class="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between">
            <h3 class="text-[13.5px] font-medium text-slate-500">Agent work · last 7 days</h3>
            <button onclick="navigateTo('cases')" class="text-[12px] font-semibold text-emerald-700 hover:text-emerald-800">Full log</button>
          </div>
          <div class="flex flex-wrap items-center gap-2 mt-1.5">
            <span class="text-[26px] font-bold text-slate-900 tracking-tight count-up" data-target="128" data-suffix="">128</span>
            <span class="text-[13px] text-slate-500 mr-1">tasks</span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">+14% vs last week</span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700">92% by policy</span>
          </div>
        </div>

        <!-- Floating Tooltip Pill -->
        <div class="flex justify-end mt-3 mb-2">
          <div id="bar-tooltip" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200/90 text-[11px] font-medium text-slate-700 shadow-2xs transition-all">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            <span>Today · 14 tasks, 13 by policy</span>
          </div>
        </div>

        <!-- 7-Bar Capsule Chart -->
        <div id="agent-bar-chart" class="grid grid-cols-7 gap-2.5 items-end pt-1"></div>
      </div>

      <!-- Card 2 (3 cols): Maintenance SLA -->
      <div onclick="navigateTo('maintenance')" class="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-card-hover p-5 flex flex-col justify-between cursor-pointer transition-all">
        <div class="flex items-center justify-between">
          <h3 class="text-[13.5px] font-medium text-slate-500">Maintenance SLA</h3>
          <span class="text-[11.5px] text-slate-400">October</span>
        </div>

        <div class="flex items-center justify-between gap-3 my-4">
          <div class="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg class="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="38" fill="none" stroke="#F1F5F9" stroke-width="10" />
              <!-- On time segment -->
              <circle id="sla-ontime-ring" class="donut-segment" cx="50" cy="50" r="38" fill="none" stroke="#059669" stroke-width="10" stroke-linecap="round" stroke-dasharray="238.76" stroke-dashoffset="238.76" />
              <!-- At risk segment -->
              <circle id="sla-risk-ring" class="donut-segment" cx="50" cy="50" r="38" fill="none" stroke="#F59E0B" stroke-width="10" stroke-dasharray="238.76" stroke-dashoffset="238.76" />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span class="text-[20px] font-bold text-slate-900 leading-none count-up" data-target="${m.slaPct}" data-suffix="%">${m.slaPct}%</span>
              <span class="text-[10px] text-slate-400 font-medium mt-0.5">on time</span>
            </div>
          </div>

          <div class="flex-1 space-y-2 text-[12px]">
            <div class="flex items-center justify-between">
              <span class="flex items-center gap-1.5 text-slate-600"><span class="w-2 h-2 rounded-full bg-emerald-600"></span>On time</span>
              <span class="font-semibold text-slate-900">${m.onTime}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="flex items-center gap-1.5 text-slate-600"><span class="w-2 h-2 rounded-full bg-amber-500"></span>At risk</span>
              <span class="font-semibold text-slate-900">${m.atRisk}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="flex items-center gap-1.5 text-slate-600"><span class="w-2 h-2 rounded-full bg-rose-500"></span>Late</span>
              <span class="font-semibold text-slate-900">${m.late}</span>
            </div>
          </div>
        </div>
        <div class="text-[11px] text-slate-400">Synced with ${DB.maintenance.length} active work orders</div>
      </div>

      <!-- Card 3 (4 cols): First reply to new leads -->
      <div class="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col justify-between">
        <div>
          <h3 class="text-[13.5px] font-medium text-slate-500">First reply to new leads</h3>
          <div class="flex items-center gap-2 mt-1.5">
            <span class="text-[24px] font-bold text-slate-900 tracking-tight">4m 12s</span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">38% faster</span>
          </div>
        </div>

        <!-- Interactive SVG Area Chart -->
        <div class="relative mt-3">
          <div id="lead-tooltip" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200/90 shadow-xs text-[10.5px] font-semibold text-slate-700 absolute right-1 top-1 z-10">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            <span>Oct 12 · 4m 12s median</span>
          </div>
          <svg viewBox="0 0 320 110" class="w-full h-28 overflow-visible">
            <defs>
              <linearGradient id="leadAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#10B981" stop-opacity="0.28"/>
                <stop offset="100%" stop-color="#10B981" stop-opacity="0.01"/>
              </linearGradient>
            </defs>
            <!-- Grid lines -->
            <line x1="28" y1="18" x2="312" y2="18" stroke="#F1F5F9" stroke-width="1" />
            <line x1="28" y1="54" x2="312" y2="54" stroke="#F1F5F9" stroke-width="1" />
            <line x1="28" y1="90" x2="312" y2="90" stroke="#E2E8F0" stroke-width="1" />
            <!-- Y Labels -->
            <text x="0" y="21" font-size="9.5" fill="#94A3B8">14m</text>
            <text x="4" y="57" font-size="9.5" fill="#94A3B8">7m</text>
            <text x="10" y="93" font-size="9.5" fill="#94A3B8">0</text>
            <!-- Area -->
            <path d="M 32 34 C 95 40, 145 50, 195 62 C 245 72, 275 74, 308 75 L 308 90 L 32 90 Z" fill="url(#leadAreaGrad)" />
            <!-- Line -->
            <path d="M 32 34 C 95 40, 145 50, 195 62 C 245 72, 275 74, 308 75" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" />
            <!-- Interactive Points -->
            <circle cx="32" cy="34" r="4" fill="#fff" stroke="#059669" stroke-width="2" class="cursor-pointer hover:r-5" onmouseenter="updateLeadTooltip('Aug 24 · 10m 45s median')" />
            <circle cx="170" cy="56" r="4" fill="#fff" stroke="#059669" stroke-width="2" class="cursor-pointer" onmouseenter="updateLeadTooltip('Sep 14 · 6m 30s median')" />
            <circle cx="308" cy="75" r="4.5" fill="#059669" stroke="#fff" stroke-width="2" class="cursor-pointer" onmouseenter="updateLeadTooltip('Oct 12 · 4m 12s median')" />
            <!-- X Labels -->
            <text x="32" y="106" font-size="9.5" fill="#94A3B8">Aug 24</text>
            <text x="152" y="106" font-size="9.5" fill="#94A3B8">Sep 14</text>
            <text x="278" y="106" font-size="9.5" fill="#475569" font-weight="600">Oct 12</text>
          </svg>
        </div>
      </div>
    </section>

    <!-- 4. BELOW-THE-FOLD: LIVE PORTFOLIO OPERATIONS INTERACTIVE TABLE -->
    <section class="mt-6 animate-enter stagger-4">
      ${renderInteractiveTable({
        key: 'today_cases',
        entity: 'cases',
        title: 'All Active Operations',
        subtitle: 'Live feed across maintenance, leasing, and compliance cases',
        items: DB.cases,
        filterField: 'status',
        filterOptions: ['All', 'Open', 'In Progress', 'Awaiting Approval', 'Resolved'],
        addLabel: 'New Case',
        columns: [
          { key: 'code', label: 'Case ID', sortable: true, render: r => `<span class="font-mono text-xs font-semibold text-emerald-700">${escapeHtml(r.code)}</span>` },
          { key: 'title', label: 'Operation', sortable: true, render: r => `
            <div class="flex items-center gap-2.5 min-w-[200px]">
              <img src="${escapeHtml(r.avatar)}" onerror="imgFallback(this,'C')" class="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-slate-200" />
              <div class="min-w-0">
                <div class="font-semibold text-slate-800 truncate">${escapeHtml(r.title)}</div>
                <div class="text-[11px] text-slate-400 truncate">${escapeHtml(r.agent)}</div>
              </div>
            </div>` },
          { key: 'property', label: 'Property', sortable: true, render: r => `<span class="text-slate-700 font-medium">${escapeHtml(r.property)}</span> <span class="text-slate-400 text-xs">· ${escapeHtml(r.unit)}</span>` },
          { key: 'priority', label: 'Priority', sortable: true, render: r => renderPriorityPill(r.priority) },
          { key: 'status', label: 'Status', sortable: true, render: r => renderClickableStatus('cases', r.id, r.status, ['Open', 'In Progress', 'Awaiting Approval', 'Resolved']) },
          { key: 'updated', label: 'Updated', sortable: true, render: r => `<span class="text-xs text-slate-400">${escapeHtml(r.updated)}</span>` }
        ]
      })}
    </section>
  `;
}

function initTodayChartsAndCounters() {
  const m = getLiveMetrics();

  // 1. Animate Donut Rings
  setTimeout(() => {
    const circ = 238.76;
    const occRing = document.getElementById('occ-donut-ring');
    if (occRing) occRing.style.strokeDashoffset = circ * (1 - m.occupancyPct / 100);

    const slaOnRing = document.getElementById('sla-ontime-ring');
    if (slaOnRing) slaOnRing.style.strokeDashoffset = circ * (1 - m.slaPct / 100);

    const slaRiskRing = document.getElementById('sla-risk-ring');
    if (slaRiskRing && m.slaTotal > 0) {
      const riskFrac = m.atRisk / m.slaTotal;
      slaRiskRing.style.strokeDashoffset = circ * (1 - riskFrac);
      slaRiskRing.style.transform = `rotate(${(m.slaPct / 100) * 360}deg)`;
      slaRiskRing.style.transformOrigin = '50px 50px';
    }
  }, 60);

  // 2. Render 7-bar capsule chart
  const barData = [
    { day: 'Thu', tasks: 16, policy: 15, pct: 56 },
    { day: 'Fri', tasks: 19, policy: 18, pct: 66 },
    { day: 'Sat', tasks: 15, policy: 14, pct: 52 },
    { day: 'Sun', tasks: 22, policy: 20, pct: 76 },
    { day: 'Mon', tasks: 23, policy: 21, pct: 80 },
    { day: 'Tue', tasks: 19, policy: 17, pct: 66 },
    { day: 'Today', tasks: 14, policy: 13, pct: 48, isToday: true },
  ];
  const barEl = document.getElementById('agent-bar-chart');
  if (barEl) {
    barEl.innerHTML = barData.map(b => `
      <div class="flex flex-col items-center gap-2 group cursor-pointer"
           onmouseenter="updateBarTooltip('${b.day} · ${b.tasks} tasks, ${b.policy} by policy')">
        <div class="w-full max-w-[26px] h-24 rounded-full bg-slate-100 flex items-end p-0.5 overflow-hidden">
          <div class="w-full rounded-full bar-grow transition-all group-hover:brightness-95 ${b.isToday ? 'bg-[#059669]' : 'bg-[#6EE7B7]'}" style="height: ${b.pct}%"></div>
        </div>
        <span class="text-[11px] ${b.isToday ? 'font-bold text-slate-900' : 'text-slate-400 font-medium'}">${b.day}</span>
      </div>
    `).join('');
  }

  // 3. Count-up numbers
  document.querySelectorAll('.count-up').forEach(el => {
    const target = parseInt(el.dataset.target, 10);
    const suffix = el.dataset.suffix || '';
    if (isNaN(target)) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = target + suffix;
      return;
    }
    let start = 0;
    const duration = 550;
    const startTime = performance.now();
    function step(now) {
      const prog = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - prog, 3);
      el.textContent = Math.round(start + (target - start) * eased) + suffix;
      if (prog < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
}

function updateBarTooltip(text) {
  const el = document.getElementById('bar-tooltip');
  if (el) el.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span><span>${escapeHtml(text)}</span>`;
}

function updateLeadTooltip(text) {
  const el = document.getElementById('lead-tooltip');
  if (el) el.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span><span>${escapeHtml(text)}</span>`;
}

function quickApproveItem(id) {
  const item = DB.approvals.find(a => a.id === id);
  if (!item) return;
  const prevStatus = item.status;
  item.status = 'Approved';
  saveDB();
  renderSidebar();
  renderCurrentView();
  showToast(`Approved: "${item.title}"`, 'success', () => {
    item.status = prevStatus;
    saveDB();
    renderSidebar();
    renderCurrentView();
    showToast('Approval undone', 'info');
  });
}

/* =========================================================================
   8. SUB-PAGE VIEWS (ALL 9 MENUS + PINNED PROPERTIES)
========================================================================= */
function renderKpiStrip(cards) {
  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5 animate-enter stagger-1">
      ${cards.map(c => `
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 flex items-center justify-between">
          <div>
            <div class="text-[11.5px] font-medium text-slate-400">${escapeHtml(c.label)}</div>
            <div class="text-[22px] font-bold text-slate-900 mt-0.5">${escapeHtml(c.value)}</div>
            ${c.sub ? `<div class="text-[11px] font-medium ${c.subColor || 'text-emerald-600'} mt-0.5">${escapeHtml(c.sub)}</div>` : ''}
          </div>
          <div class="w-10 h-10 rounded-xl ${c.iconBg || 'bg-emerald-50 text-emerald-600'} flex items-center justify-center shrink-0">
            <i data-lucide="${c.icon}" class="w-5 h-5"></i>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderApprovalsView() {
  const pending = DB.approvals.filter(a => a.status === 'Pending').length;
  const approved = DB.approvals.filter(a => a.status === 'Approved').length;
  const rejected = DB.approvals.filter(a => a.status === 'Rejected').length;
  return `
    ${renderKpiStrip([
      { label: 'Pending Decisions', value: pending, sub: 'Sorted by urgency', icon: 'clock', iconBg: 'bg-amber-50 text-amber-600', subColor: 'text-amber-600' },
      { label: 'Approved Today', value: approved, sub: 'Executed by agents', icon: 'check-circle-2' },
      { label: 'Rejected / Held', value: rejected, sub: 'Requires follow-up', icon: 'x-circle', iconBg: 'bg-rose-50 text-rose-600', subColor: 'text-slate-500' },
      { label: 'Policy Compliance', value: '92%', sub: '+4% vs last week', icon: 'shield-check' },
    ])}
    <div class="animate-enter stagger-2">
      ${renderInteractiveTable({
        key: 'approvals',
        entity: 'approvals',
        title: 'Decision Queue',
        subtitle: 'Approve, review, edit, or create agent-drafted actions',
        items: DB.approvals,
        filterField: 'status',
        filterOptions: ['All', 'Pending', 'Approved', 'Rejected'],
        addLabel: 'New Approval',
        columns: [
          { key: 'title', label: 'Action', sortable: true, render: r => `
            <div class="flex items-center gap-2.5 min-w-[220px]">
              <img src="${escapeHtml(r.avatar)}" onerror="imgFallback(this,'A')" class="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200" />
              <div class="min-w-0">
                <div class="font-semibold text-slate-800 truncate">${escapeHtml(r.title)}</div>
                <div class="text-[11px] text-slate-400 truncate">${escapeHtml(r.agent)} · ${escapeHtml(r.location)}</div>
              </div>
            </div>` },
          { key: 'tag', label: 'Policy Tag', sortable: true, render: r => `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium ${r.tagType === 'emerald' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${escapeHtml(r.tag)}</span>` },
          { key: 'amount', label: 'Amount', sortable: true, render: r => r.amount > 0 ? `<span class="font-semibold text-slate-800">$${Number(r.amount).toLocaleString()}</span>` : `<span class="text-slate-400">—</span>` },
          { key: 'status', label: 'Status', sortable: true, render: r => renderClickableStatus('approvals', r.id, r.status, ['Pending', 'Approved', 'Rejected']) },
          { key: 'timeAgo', label: 'Age', sortable: false, render: r => `<span class="text-xs text-slate-400">${escapeHtml(r.timeAgo)}</span>` }
        ]
      })}
    </div>
  `;
}

function renderCasesView() {
  const open = DB.cases.filter(c => c.status !== 'Resolved').length;
  const high = DB.cases.filter(c => c.priority === 'High' && c.status !== 'Resolved').length;
  const resolved = DB.cases.filter(c => c.status === 'Resolved').length;
  return `
    ${renderKpiStrip([
      { label: 'Active Cases', value: open, sub: 'Across all properties', icon: 'briefcase' },
      { label: 'High Priority', value: high, sub: 'Immediate attention', icon: 'alert-triangle', iconBg: 'bg-amber-50 text-amber-600', subColor: 'text-amber-600' },
      { label: 'Resolved Cases', value: resolved, sub: 'Avg resolution 4.2h', icon: 'check-check' },
      { label: 'Total Logged', value: DB.cases.length, sub: 'Sample workspace', icon: 'database', iconBg: 'bg-slate-100 text-slate-600', subColor: 'text-slate-500' },
    ])}
    <div class="animate-enter stagger-2">
      ${renderInteractiveTable({
        key: 'cases',
        entity: 'cases',
        title: 'Cases & Operations Log',
        subtitle: 'Track every tenant, owner, and vendor case in real time',
        items: DB.cases,
        filterField: 'status',
        filterOptions: ['All', 'Open', 'In Progress', 'Awaiting Approval', 'Resolved'],
        addLabel: 'New Case',
        columns: [
          { key: 'code', label: 'ID', sortable: true, render: r => `<span class="font-mono text-xs font-semibold text-emerald-700">${escapeHtml(r.code)}</span>` },
          { key: 'title', label: 'Case Title', sortable: true, render: r => `
            <div class="flex items-center gap-2.5 min-w-[200px]">
              <img src="${escapeHtml(r.avatar)}" onerror="imgFallback(this,'C')" class="w-7 h-7 rounded-full object-cover shrink-0" />
              <div class="min-w-0">
                <div class="font-semibold text-slate-800 truncate">${escapeHtml(r.title)}</div>
                <div class="text-[11px] text-slate-400 truncate">${escapeHtml(r.agent)}</div>
              </div>
            </div>` },
          { key: 'property', label: 'Property', sortable: true, render: r => `<span class="font-medium text-slate-700">${escapeHtml(r.property)}</span> <span class="text-xs text-slate-400">· ${escapeHtml(r.unit)}</span>` },
          { key: 'priority', label: 'Priority', sortable: true, render: r => renderPriorityPill(r.priority) },
          { key: 'status', label: 'Status', sortable: true, render: r => renderClickableStatus('cases', r.id, r.status, ['Open', 'In Progress', 'Awaiting Approval', 'Resolved']) },
        ]
      })}
    </div>
  `;
}

function renderLeasingView() {
  const tours = DB.leasing.filter(l => l.stage === 'Tour Scheduled').length;
  const signed = DB.leasing.filter(l => l.stage === 'Lease Signed').length;
  const avgRent = DB.leasing.length ? Math.round(DB.leasing.reduce((s, l) => s + Number(l.rent || 0), 0) / DB.leasing.length) : 0;
  return `
    ${renderKpiStrip([
      { label: 'Active Prospects', value: DB.leasing.length, sub: '4m 12s median reply', icon: 'key-round' },
      { label: 'Tours Scheduled', value: tours, sub: 'Next tour today 10:30 AM', icon: 'calendar', iconBg: 'bg-amber-50 text-amber-600', subColor: 'text-amber-600' },
      { label: 'Leases Signed', value: signed, sub: '100% digital execution', icon: 'file-check-2' },
      { label: 'Avg Monthly Rent', value: '$' + avgRent.toLocaleString(), sub: '+2.4% vs market', icon: 'dollar-sign' },
    ])}
    <div class="animate-enter stagger-2">
      ${renderInteractiveTable({
        key: 'leasing',
        entity: 'leasing',
        title: 'Leasing Pipeline & Renewals',
        subtitle: 'Manage tours, applications, and upcoming lease signings',
        items: DB.leasing,
        filterField: 'stage',
        filterOptions: ['All', 'Tour Scheduled', 'Under Review', 'Renewal Offered', 'Lease Signed'],
        addLabel: 'Add Prospect',
        columns: [
          { key: 'applicant', label: 'Applicant', sortable: true, render: r => `
            <div class="flex items-center gap-2.5 min-w-[180px]">
              <img src="${escapeHtml(r.avatar)}" onerror="imgFallback(this,'L')" class="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200" />
              <div class="min-w-0">
                <div class="font-semibold text-slate-800 truncate">${escapeHtml(r.applicant)}</div>
                <div class="text-[11px] text-slate-400">Move-in: ${escapeHtml(r.moveIn)}</div>
              </div>
            </div>` },
          { key: 'property', label: 'Property & Unit', sortable: true, render: r => `<span class="font-medium text-slate-700">${escapeHtml(r.property)}</span> <span class="text-xs text-slate-400">· ${escapeHtml(r.unit)}</span>` },
          { key: 'rent', label: 'Monthly Rent', sortable: true, render: r => `<span class="font-semibold text-slate-900">$${Number(r.rent).toLocaleString()}/mo</span>` },
          { key: 'stage', label: 'Stage', sortable: true, render: r => renderClickableStatus('leasing', r.id, r.stage, ['Tour Scheduled', 'Under Review', 'Renewal Offered', 'Lease Signed'], 'stage') },
        ]
      })}
    </div>
  `;
}

function renderMaintenanceView() {
  const m = getLiveMetrics();
  const totalCost = DB.maintenance.reduce((s, x) => s + Number(x.cost || 0), 0);
  return `
    ${renderKpiStrip([
      { label: 'SLA On-Time Rate', value: m.slaPct + '%', sub: `${m.onTime} on time · ${m.atRisk} at risk`, icon: 'wrench' },
      { label: 'Open Work Orders', value: m.openMaintenanceCount, sub: 'Synced to sidebar badge', icon: 'clipboard-list', iconBg: 'bg-amber-50 text-amber-600', subColor: 'text-amber-600' },
      { label: 'Late / Escalated', value: m.late, sub: 'Sample escalation status', icon: 'alert-circle', iconBg: 'bg-rose-50 text-rose-600', subColor: 'text-rose-600' },
      { label: 'Active Spend', value: '$' + totalCost.toLocaleString(), sub: 'Current work orders', icon: 'receipt' },
    ])}
    <div class="animate-enter stagger-2">
      ${renderInteractiveTable({
        key: 'maintenance',
        entity: 'maintenance',
        title: 'Maintenance Work Orders',
        subtitle: 'Updating SLA status automatically recalculates the Today dashboard SLA donut',
        items: DB.maintenance,
        filterField: 'sla',
        filterOptions: ['All', 'On time', 'At risk', 'Late'],
        addLabel: 'New Work Order',
        columns: [
          { key: 'title', label: 'Work Order', sortable: true, render: r => `
            <div class="flex items-center gap-2.5 min-w-[200px]">
              <img src="${escapeHtml(r.avatar)}" onerror="imgFallback(this,'M')" class="w-8 h-8 rounded-lg object-cover shrink-0 ring-1 ring-slate-200" />
              <div class="min-w-0">
                <div class="font-semibold text-slate-800 truncate">${escapeHtml(r.title)}</div>
                <div class="text-[11px] text-slate-400 truncate">${escapeHtml(r.vendor)} · ${escapeHtml(r.scheduled)}</div>
              </div>
            </div>` },
          { key: 'property', label: 'Location', sortable: true, render: r => `<span class="font-medium text-slate-700">${escapeHtml(r.property)}</span> <span class="text-xs text-slate-400">· ${escapeHtml(r.unit)}</span>` },
          { key: 'cost', label: 'Est. Cost', sortable: true, render: r => `<span class="font-semibold text-slate-800">$${Number(r.cost).toLocaleString()}</span>` },
          { key: 'sla', label: 'SLA', sortable: true, render: r => renderClickableStatus('maintenance', r.id, r.sla, ['On time', 'At risk', 'Late'], 'sla') },
          { key: 'status', label: 'Status', sortable: true, render: r => renderClickableStatus('maintenance', r.id, r.status, ['Open', 'Pending Approval', 'Scheduled', 'In Progress', 'Completed']) },
        ]
      })}
    </div>
  `;
}

function setPropertiesViewMode(mode) {
  propertiesViewMode = mode;
  renderCurrentView();
}

function renderPropertiesView() {
  const m = getLiveMetrics();
  return `
    ${renderKpiStrip([
      { label: 'Total Properties', value: DB.properties.length, sub: '3 pinned in sidebar', icon: 'building-2' },
      { label: 'Total Doors', value: m.totalDoors, sub: `${m.totalOccupied} occupied`, icon: 'door-open' },
      { label: 'Portfolio Occupancy', value: m.occupancyPct + '%', sub: 'Live Portfolio Pulse sync', icon: 'pie-chart' },
      { label: 'Vacant / On Notice', value: `${m.totalVacant} / ${m.totalOnNotice}`, sub: 'Ready for leasing', icon: 'home', iconBg: 'bg-amber-50 text-amber-600', subColor: 'text-amber-600' },
    ])}

    <div class="flex flex-wrap items-center justify-between gap-3 mb-4 animate-enter stagger-2">
      <div class="inline-flex bg-white border border-slate-200/90 rounded-xl p-1 shadow-2xs">
        <button onclick="setPropertiesViewMode('grid')" class="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${propertiesViewMode === 'grid' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'}">
          <i data-lucide="layout-grid" class="w-3.5 h-3.5"></i> Visual Grid
        </button>
        <button onclick="setPropertiesViewMode('table')" class="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${propertiesViewMode === 'table' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'}">
          <i data-lucide="table-2" class="w-3.5 h-3.5"></i> Interactive Table
        </button>
      </div>
      <button onclick="openCrudModal('properties')" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all">
        <i data-lucide="plus" class="w-4 h-4"></i> Add Property
      </button>
    </div>

    ${propertiesViewMode === 'grid' ? `
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 animate-enter stagger-3">
        ${DB.properties.map(p => {
          const occ = p.doors > 0 ? Math.round((p.occupied / p.doors) * 100) : 0;
          return `
            <div class="bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-card-hover overflow-hidden transition-all flex flex-col group">
              <div class="relative h-44 overflow-hidden cursor-pointer" onclick="navigateTo('property:${p.id}')">
                <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" onerror="imgFallback(this,'${escapeHtml(p.name[0])}')" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent"></div>
                <div class="absolute top-3 right-3 flex items-center gap-1.5">
                  ${p.pinned ? `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-400/95 text-slate-950">Pinned</span>` : ''}
                  <span class="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-500/95 text-white">${occ}% Occupied</span>
                </div>
                <div class="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <div class="text-base font-semibold leading-tight">${escapeHtml(p.name)}</div>
                  <div class="text-xs text-white/80 flex items-center gap-1 mt-0.5"><i data-lucide="map-pin" class="w-3 h-3"></i> ${escapeHtml(p.address)}</div>
                </div>
              </div>
              <div class="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div class="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                    <span>Occupancy (${p.occupied}/${p.doors} doors)</span>
                    <span class="font-semibold text-slate-800">${p.vacant} vacant</span>
                  </div>
                  <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div class="h-full rounded-full bg-emerald-600" style="width:${occ}%"></div>
                  </div>
                </div>
                <div class="flex items-center justify-between pt-3.5 mt-4 border-t border-slate-100">
                  <button onclick="navigateTo('property:${p.id}')" class="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1">
                    Open Dashboard <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                  </button>
                  <div class="flex items-center gap-1">
                    <button onclick="openCrudModal('properties', '${p.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50" title="Edit"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                    <button onclick="confirmDeleteItem('properties', '${p.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50" title="Delete"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="animate-enter stagger-3">
        ${renderInteractiveTable({
          key: 'properties',
          entity: 'properties',
          title: 'Portfolio Directory',
          subtitle: 'Editing doors or occupancy automatically updates Portfolio Pulse on Today',
          items: DB.properties,
          filterField: 'status',
          filterOptions: ['All', 'Active', 'Maintenance'],
          addLabel: 'Add Property',
          columns: [
            { key: 'name', label: 'Property', sortable: true, render: r => `
              <div class="flex items-center gap-2.5 min-w-[200px]">
                <img src="${escapeHtml(r.image)}" onerror="imgFallback(this,'P')" class="w-9 h-9 rounded-lg object-cover shrink-0 ring-1 ring-slate-200" />
                <div class="min-w-0">
                  <div class="font-semibold text-slate-800 truncate">${escapeHtml(r.name)}</div>
                  <div class="text-[11px] text-slate-400 truncate">${escapeHtml(r.address)}</div>
                </div>
              </div>` },
            { key: 'doors', label: 'Doors', sortable: true, render: r => `<span class="font-semibold text-slate-800">${r.doors}</span>` },
            { key: 'occupied', label: 'Occupied', sortable: true, render: r => `<span class="text-emerald-700 font-semibold">${r.occupied}</span> <span class="text-xs text-slate-400">(${r.doors ? Math.round(r.occupied/r.doors*100) : 0}%)</span>` },
            { key: 'onNotice', label: 'On Notice', sortable: true, render: r => `<span class="text-amber-600 font-medium">${r.onNotice}</span>` },
            { key: 'status', label: 'Status', sortable: true, render: r => renderClickableStatus('properties', r.id, r.status, ['Active', 'Maintenance']) },
          ]
        })}
      </div>
    `}
  `;
}

function renderOwnersView() {
  const totalDisb = DB.owners.reduce((s, o) => s + Number(o.monthlyDisbursement || 0), 0);
  return `
    ${renderKpiStrip([
      { label: 'Portfolio Owners', value: DB.owners.length, sub: '100% portal enrolled', icon: 'users' },
      { label: 'Monthly Disbursements', value: '$' + (totalDisb / 1000).toFixed(1) + 'k', sub: 'Scheduled Oct 15', icon: 'banknote' },
      { label: 'Reports Sent', value: DB.owners.filter(o => o.reportStatus === 'Sent').length, sub: 'September packets', icon: 'mail-check' },
      { label: 'Pending Sign-off', value: DB.owners.filter(o => o.reportStatus !== 'Sent').length, sub: 'Drafted by Owner Agent', icon: 'clock', iconBg: 'bg-amber-50 text-amber-600', subColor: 'text-amber-600' },
    ])}
    <div class="animate-enter stagger-2">
      ${renderInteractiveTable({
        key: 'owners',
        entity: 'owners',
        title: 'Owner Directory & Statements',
        subtitle: 'Manage owner communications, disbursements, and monthly reporting',
        items: DB.owners,
        filterField: 'reportStatus',
        filterOptions: ['All', 'Ready to Send', 'Sent', 'Reviewing'],
        addLabel: 'Add Owner',
        columns: [
          { key: 'name', label: 'Owner', sortable: true, render: r => `
            <div class="flex items-center gap-2.5 min-w-[190px]">
              <img src="${escapeHtml(r.avatar)}" onerror="imgFallback(this,'O')" class="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200" />
              <div class="min-w-0">
                <div class="font-semibold text-slate-800 truncate">${escapeHtml(r.name)}</div>
                <div class="text-[11px] text-slate-400 truncate">${escapeHtml(r.email)}</div>
              </div>
            </div>` },
          { key: 'units', label: 'Portfolio', sortable: true, render: r => `<span class="font-medium text-slate-700">${r.propertiesCount} prop · ${r.units} units</span>` },
          { key: 'monthlyDisbursement', label: 'Disbursement', sortable: true, render: r => `<span class="font-semibold text-slate-900">$${Number(r.monthlyDisbursement).toLocaleString()}</span>` },
          { key: 'reportStatus', label: 'Sep Report', sortable: true, render: r => renderClickableStatus('owners', r.id, r.reportStatus, ['Ready to Send', 'Reviewing', 'Sent'], 'reportStatus') },
        ]
      })}
    </div>
  `;
}

function renderAgentsView() {
  return `
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6 animate-enter stagger-1">
      ${DB.agents.map(ag => `
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col justify-between">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3">
              <img src="${escapeHtml(ag.avatar)}" onerror="imgFallback(this,'AI')" class="w-10 h-10 rounded-full object-cover ring-2 ${ag.active ? 'ring-emerald-400' : 'ring-slate-200'}" />
              <div>
                <div class="text-sm font-semibold text-slate-900">${escapeHtml(ag.name)}</div>
                <div class="text-[11px] font-medium ${ag.active ? 'text-emerald-600' : 'text-slate-400'}">${ag.active ? '● Running' : '○ Paused'}</div>
              </div>
            </div>
            <button onclick="toggleAgent('${ag.id}')" class="w-10 h-5 rounded-full transition-colors p-0.5 ${ag.active ? 'bg-emerald-600' : 'bg-slate-200'}">
              <div class="w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${ag.active ? 'translate-x-5' : 'translate-x-0'}"></div>
            </button>
          </div>
          <p class="text-xs text-slate-500 mt-3 leading-relaxed">${escapeHtml(ag.role)}</p>
          <div class="flex items-center justify-between pt-3 mt-4 border-t border-slate-100 text-xs">
            <span class="text-slate-400">7d tasks: <strong class="text-slate-800">${ag.tasks7d}</strong></span>
            <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">${ag.accuracy} policy</span>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="animate-enter stagger-2">
      ${renderInteractiveTable({
        key: 'policies',
        entity: 'policies',
        title: 'Guardrails & Automation Policies',
        subtitle: 'Define financial thresholds, legal notice rules, and approval requirements',
        items: DB.policies,
        filterField: 'status',
        filterOptions: ['All', 'Active', 'Paused'],
        addLabel: 'New Policy',
        columns: [
          { key: 'name', label: 'Policy Rule', sortable: true, render: r => `<span class="font-semibold text-slate-800">${escapeHtml(r.name)}</span>` },
          { key: 'agent', label: 'Assigned Agent', sortable: true, render: r => `<span class="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">${escapeHtml(r.agent)}</span>` },
          { key: 'threshold', label: 'Threshold / Trigger', sortable: true, render: r => `<span class="text-slate-700 font-medium">${escapeHtml(r.threshold)}</span>` },
          { key: 'action', label: 'Required Action', sortable: true, render: r => `<span class="text-slate-600">${escapeHtml(r.action)}</span>` },
          { key: 'status', label: 'Status', sortable: true, render: r => renderClickableStatus('policies', r.id, r.status, ['Active', 'Paused']) },
        ]
      })}
    </div>
  `;
}

function toggleAgent(id) {
  const ag = DB.agents.find(a => a.id === id);
  if (!ag) return;
  ag.active = !ag.active;
  saveDB();
  renderSidebar();
  renderCurrentView();
  showToast(`${ag.name} ${ag.active ? 'activated' : 'paused'}`, 'info');
}

function renderSettingsView() {
  const s = DB.settings;
  return `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-enter stagger-1">
      <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 space-y-5">
        <div>
          <h3 class="text-base font-semibold text-slate-900">Workspace Identity & Sync</h3>
          <p class="text-xs text-slate-400 mt-0.5">Customize your Heroes Property Group branding and cloud sync cadence.</p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">Brand Name</label>
            <input id="set-brand-name" type="text" value="${escapeHtml(s.brandName)}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">Organization Subtitle</label>
            <input id="set-brand-sub" type="text" value="${escapeHtml(s.brandSub)}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5">HeroesCloud Sync Frequency</label>
          <select id="set-sync" class="w-full sm:w-64 px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500">
            <option ${s.syncInterval === 'Real-time (Webhooks)' ? 'selected' : ''}>Real-time (Webhooks)</option>
            <option ${s.syncInterval === 'Every 5 minutes' ? 'selected' : ''}>Every 5 minutes</option>
            <option ${s.syncInterval === 'Every 15 minutes' ? 'selected' : ''}>Every 15 minutes</option>
          </select>
        </div>
        <div class="pt-2 flex justify-end">
          <button onclick="saveSettingsForm()" class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-all">Save Preferences</button>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 flex flex-col justify-between space-y-5">
        <div>
          <h3 class="text-base font-semibold text-slate-900">Data Persistence</h3>
          <p class="text-xs text-slate-500 mt-1 leading-relaxed">All changes across approvals, cases, leasing, maintenance, properties, and owners are automatically saved in your browser's <code class="px-1 py-0.5 bg-slate-100 rounded text-[11px]">localStorage</code>.</p>
        </div>
        <div class="space-y-2.5">
          <button onclick="exportDataBackup()" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-all">
            <i data-lucide="download" class="w-4 h-4 text-emerald-600"></i> Export JSON Backup
          </button>
          <button onclick="confirmResetDefault()" class="w-full px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center justify-center gap-2 transition-all">
            <i data-lucide="rotate-ccw" class="w-4 h-4"></i> Reset Data Default
          </button>
        </div>
      </div>
    </div>
  `;
}

function saveSettingsForm() {
  DB.settings.brandName = document.getElementById('set-brand-name').value.trim() || 'Heroes';
  DB.settings.brandSub = document.getElementById('set-brand-sub').value.trim() || 'Heroes Property Group';
  DB.settings.syncInterval = document.getElementById('set-sync').value;
  saveDB();
  renderSidebar();
  showToast('Workspace preferences saved', 'success');
}

function renderPinnedPropertyView(prop) {
  const occ = prop.doors > 0 ? Math.round((prop.occupied / prop.doors) * 100) : 0;
  const propMaint = DB.maintenance.filter(m => m.property === prop.name);
  const propCases = DB.cases.filter(c => c.property === prop.name);
  return `
    <div class="relative rounded-2xl overflow-hidden h-48 mb-5 shadow-md animate-enter stagger-1">
      <img src="${escapeHtml(prop.image)}" alt="${escapeHtml(prop.name)}" onerror="imgFallback(this,'P')" class="w-full h-full object-cover" />
      <div class="absolute inset-0 bg-gradient-to-t from-[#042420]/90 via-[#042420]/35 to-transparent"></div>
      <div class="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4 text-white">
        <div>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/90 text-white">${occ}% Occupied · ${prop.doors} Doors</span>
          <h2 class="text-2xl font-bold mt-2">${escapeHtml(prop.name)}</h2>
          <p class="text-xs text-emerald-100/80 mt-0.5">${escapeHtml(prop.address)} · Manager: ${escapeHtml(prop.manager)}</p>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="openCrudModal('maintenance', null, { property: '${escapeHtml(prop.name)}' })" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5">
            <i data-lucide="plus" class="w-4 h-4"></i> Add Work Order
          </button>
          <button onclick="openCrudModal('properties', '${prop.id}')" class="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white text-xs font-semibold border border-white/20">
            Edit Property
          </button>
        </div>
      </div>
    </div>

    ${renderKpiStrip([
      { label: 'Total Doors', value: prop.doors, sub: `${prop.occupied} occupied`, icon: 'building-2' },
      { label: 'Vacant Units', value: prop.vacant, sub: `${prop.onNotice} on notice`, icon: 'door-open', iconBg: 'bg-amber-50 text-amber-600', subColor: 'text-amber-600' },
      { label: 'Active Work Orders', value: propMaint.length, sub: 'Property maintenance', icon: 'wrench' },
      { label: 'Logged Cases', value: propCases.length, sub: 'All operations', icon: 'briefcase' },
    ])}

    <div class="animate-enter stagger-2">
      ${renderInteractiveTable({
        key: 'prop_' + prop.id,
        entity: 'maintenance',
        title: `${prop.name} — Maintenance & Work Orders`,
        subtitle: 'Filtered live work orders for this property',
        items: propMaint,
        filterField: 'sla',
        filterOptions: ['All', 'On time', 'At risk', 'Late'],
        addLabel: 'Add Work Order',
        columns: [
          { key: 'title', label: 'Work Order', sortable: true, render: r => `<span class="font-semibold text-slate-800">${escapeHtml(r.title)}</span>` },
          { key: 'unit', label: 'Unit', sortable: true, render: r => `<span class="text-slate-600">${escapeHtml(r.unit)}</span>` },
          { key: 'vendor', label: 'Vendor', sortable: true, render: r => `<span class="text-slate-600">${escapeHtml(r.vendor)}</span>` },
          { key: 'cost', label: 'Cost', sortable: true, render: r => `<span class="font-semibold text-slate-800">$${Number(r.cost).toLocaleString()}</span>` },
          { key: 'sla', label: 'SLA', sortable: true, render: r => renderClickableStatus('maintenance', r.id, r.sla, ['On time', 'At risk', 'Late'], 'sla') },
        ]
      })}
    </div>
  `;
}

/* =========================================================================
   9. ULTRA-INTERACTIVE TABLE ENGINE (SEARCH, FILTER, SORT, PAGINATION, BULK)
========================================================================= */
function renderPriorityPill(p) {
  const cls = p === 'High' ? 'bg-rose-50 text-rose-700 border-rose-200/70' : p === 'Medium' ? 'bg-amber-50 text-amber-700 border-amber-200/70' : 'bg-slate-100 text-slate-600 border-slate-200';
  return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cls}">${escapeHtml(p)}</span>`;
}

function renderClickableStatus(entity, id, value, cycleList, field = 'status') {
  const green = ['Approved', 'Resolved', 'Completed', 'Lease Signed', 'On time', 'Active', 'Sent'];
  const amber = ['Pending', 'Awaiting Approval', 'At risk', 'Under Review', 'Renewal Offered', 'Pending Approval', 'Ready to Send', 'Reviewing'];
  const red = ['Rejected', 'Late', 'Paused'];
  let cls = 'bg-teal-50 text-teal-700 border-teal-200/70';
  if (green.includes(value)) cls = 'bg-emerald-50 text-emerald-700 border-emerald-200/70';
  else if (amber.includes(value)) cls = 'bg-amber-50 text-amber-700 border-amber-200/70';
  else if (red.includes(value)) cls = 'bg-rose-50 text-rose-700 border-rose-200/70';

  const encodedList = encodeURIComponent(JSON.stringify(cycleList));
  return `
    <button onclick="event.stopPropagation(); cycleEntityStatus('${entity}', '${id}', '${field}', '${encodedList}')"
            title="Click to cycle status"
            class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border hover:brightness-95 transition-all cursor-pointer ${cls}">
      <span class="w-1.5 h-1.5 rounded-full bg-current opacity-80"></span>
      ${escapeHtml(value)}
    </button>
  `;
}

function cycleEntityStatus(entity, id, field, encodedList) {
  const list = JSON.parse(decodeURIComponent(encodedList));
  const item = DB[entity].find(x => x.id === id);
  if (!item) return;
  const idx = list.indexOf(item[field]);
  item[field] = list[(idx + 1) % list.length];
  saveDB();
  renderSidebar();
  renderCurrentView();
  showToast(`Updated ${field} to "${item[field]}"`, 'success');
}

function renderInteractiveTable(cfg) {
  const st = getTableState(cfg.key);

  // 1. Filter & Search
  let rows = cfg.items.filter(item => {
    if (st.filter !== 'All' && item[cfg.filterField] !== st.filter) return false;
    if (st.search.trim()) {
      const q = st.search.toLowerCase();
      return Object.values(item).some(v => String(v || '').toLowerCase().includes(q));
    }
    return true;
  });

  // 2. Sort
  if (st.sortCol) {
    rows = [...rows].sort((a, b) => {
      const va = a[st.sortCol];
      const vb = b[st.sortCol];
      if (typeof va === 'number' && typeof vb === 'number') {
        return st.sortDir === 'asc' ? va - vb : vb - va;
      }
      return st.sortDir === 'asc'
        ? String(va || '').localeCompare(String(vb || ''))
        : String(vb || '').localeCompare(String(va || ''));
    });
  }

  // 3. Pagination
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / st.perPage));
  if (st.page > totalPages) st.page = totalPages;
  const startIdx = (st.page - 1) * st.perPage;
  const pageRows = rows.slice(startIdx, startIdx + st.perPage);
  const allPageSelected = pageRows.length > 0 && pageRows.every(r => st.selected.has(r.id));

  return `
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
      <!-- Table Header & Controls -->
      <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 class="text-[15.5px] font-semibold text-slate-900">${escapeHtml(cfg.title)}</h3>
          <p class="text-[12px] text-slate-400 mt-0.5">${escapeHtml(cfg.subtitle)}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative">
            <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input type="text" value="${escapeHtml(st.search)}"
                   oninput="updateTableState('${cfg.key}', { search: this.value, page: 1 })"
                   placeholder="Search..."
                   class="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs w-44 sm:w-52 focus:outline-none focus:border-emerald-500" />
          </div>
          <select onchange="updateTableState('${cfg.key}', { filter: this.value, page: 1 })"
                  class="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:border-emerald-500">
            ${cfg.filterOptions.map(opt => `<option value="${escapeHtml(opt)}" ${st.filter === opt ? 'selected' : ''}>${opt === 'All' ? 'All Status' : escapeHtml(opt)}</option>`).join('')}
          </select>
          <button onclick="openCrudModal('${cfg.entity}')" class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i> ${escapeHtml(cfg.addLabel)}
          </button>
        </div>
      </div>

      <!-- Bulk Action Bar (Dynamic when >= 1 selected) -->
      ${st.selected.size > 0 ? `
        <div class="px-5 py-2.5 bg-emerald-950 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-full bg-emerald-500 font-bold">${st.selected.size}</span>
            <span>item${st.selected.size > 1 ? 's' : ''} selected</span>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="bulkApproveSelected('${cfg.key}', '${cfg.entity}')" class="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold transition-colors">Mark Approved / Done</button>
            <button onclick="bulkDeleteSelected('${cfg.key}', '${cfg.entity}')" class="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 font-semibold transition-colors">Delete Selected</button>
            <button onclick="clearTableSelection('${cfg.key}')" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-emerald-100">Clear</button>
          </div>
        </div>
      ` : ''}

      <!-- Horizontal Scroll Wrapper -->
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th class="py-3 pl-5 pr-2 w-10">
                <input type="checkbox" ${allPageSelected ? 'checked' : ''}
                       onchange="toggleSelectAllPage('${cfg.key}', ${JSON.stringify(pageRows.map(r => r.id)).replace(/"/g, '&quot;')}, this.checked)"
                       class="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer" />
              </th>
              ${cfg.columns.map(col => `
                <th class="py-3 px-3 ${col.sortable ? 'cursor-pointer hover:text-slate-700 select-none' : ''}"
                    ${col.sortable ? `onclick="toggleTableSort('${cfg.key}', '${col.key}')"` : ''}>
                  <div class="inline-flex items-center gap-1">
                    ${escapeHtml(col.label)}
                    ${col.sortable ? `
                      <span class="text-[10px] ${st.sortCol === col.key ? 'text-emerald-600 font-bold' : 'text-slate-300'}">
                        ${st.sortCol === col.key ? (st.sortDir === 'asc' ? '▲' : '▼') : '⇅'}
                      </span>
                    ` : ''}
                  </div>
                </th>
              `).join('')}
              <th class="py-3 pl-3 pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-[13px]">
            ${pageRows.length === 0 ? `
              <tr>
                <td colspan="${cfg.columns.length + 2}" class="py-12 text-center">
                  <div class="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                    <i data-lucide="search-x" class="w-5 h-5"></i>
                  </div>
                  <div class="text-sm font-semibold text-slate-700">No matching records found</div>
                  <p class="text-xs text-slate-400 mt-0.5">Try adjusting your search query or status filter.</p>
                  <button onclick="updateTableState('${cfg.key}', { search: '', filter: 'All', page: 1 })" class="mt-3 px-3.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold">Reset Filters</button>
                </td>
              </tr>
            ` : pageRows.map(row => `
              <tr onclick="openEntityDetail('${cfg.entity}', '${row.id}')" class="hover:bg-emerald-50/35 transition-colors cursor-pointer group ${st.selected.has(row.id) ? 'bg-emerald-50/50' : ''}">
                <td class="py-3 pl-5 pr-2" onclick="event.stopPropagation()">
                  <input type="checkbox" ${st.selected.has(row.id) ? 'checked' : ''}
                         onchange="toggleRowSelect('${cfg.key}', '${row.id}', this.checked)"
                         class="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer" />
                </td>
                ${cfg.columns.map(col => `<td class="py-3 px-3 whitespace-nowrap">${col.render(row)}</td>`).join('')}
                <td class="py-3 pl-3 pr-5 text-right whitespace-nowrap" onclick="event.stopPropagation()">
                  <div class="inline-flex items-center gap-1">
                    <button onclick="openEntityDetail('${cfg.entity}', '${row.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50" title="View Detail">
                      <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                    </button>
                    <button onclick="openCrudModal('${cfg.entity}', '${row.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50" title="Edit">
                      <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    </button>
                    <button onclick="confirmDeleteItem('${cfg.entity}', '${row.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50" title="Delete">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Pagination Footer -->
      <div class="px-5 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <div class="flex items-center gap-3">
          <span>Showing <strong>${total === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + st.perPage, total)}</strong> of <strong>${total}</strong> entries</span>
          <select onchange="updateTableState('${cfg.key}', { perPage: Number(this.value), page: 1 })" class="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700">
            ${[5, 10, 20].map(n => `<option value="${n}" ${st.perPage === n ? 'selected' : ''}>${n} / page</option>`).join('')}
          </select>
        </div>
        <div class="flex items-center gap-1">
          <button ${st.page <= 1 ? 'disabled' : ''} onclick="updateTableState('${cfg.key}', { page: ${st.page - 1} })"
                  class="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium">Prev</button>
          <span class="px-2.5 py-1 font-semibold text-slate-700">Page ${st.page} / ${totalPages}</span>
          <button ${st.page >= totalPages ? 'disabled' : ''} onclick="updateTableState('${cfg.key}', { page: ${st.page + 1} })"
                  class="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium">Next</button>
        </div>
      </div>
    </div>
  `;
}

function updateTableState(key, patch) {
  Object.assign(getTableState(key), patch);
  renderCurrentView();
}

function toggleTableSort(key, col) {
  const st = getTableState(key);
  if (st.sortCol === col) {
    st.sortDir = st.sortDir === 'asc' ? 'desc' : 'asc';
  } else {
    st.sortCol = col;
    st.sortDir = 'asc';
  }
  renderCurrentView();
}

function toggleRowSelect(key, id, checked) {
  const st = getTableState(key);
  if (checked) st.selected.add(id);
  else st.selected.delete(id);
  renderCurrentView();
}

function toggleSelectAllPage(key, ids, checked) {
  const st = getTableState(key);
  ids.forEach(id => checked ? st.selected.add(id) : st.selected.delete(id));
  renderCurrentView();
}

function clearTableSelection(key) {
  getTableState(key).selected.clear();
  renderCurrentView();
}

function bulkApproveSelected(key, entity) {
  const st = getTableState(key);
  const count = st.selected.size;
  DB[entity].forEach(item => {
    if (st.selected.has(item.id)) {
      if (entity === 'approvals') item.status = 'Approved';
      else if (entity === 'cases') item.status = 'Resolved';
      else if (entity === 'maintenance') { item.status = 'Completed'; item.sla = 'On time'; }
      else if (entity === 'leasing') item.stage = 'Lease Signed';
      else if (entity === 'owners') item.reportStatus = 'Sent';
      else if (entity === 'policies') item.status = 'Active';
    }
  });
  st.selected.clear();
  saveDB();
  renderSidebar();
  renderCurrentView();
  showToast(`Updated ${count} selected item(s)`, 'success');
}

function bulkDeleteSelected(key, entity) {
  const st = getTableState(key);
  const ids = Array.from(st.selected);
  openConfirmModal({
    title: `Delete ${ids.length} selected items?`,
    message: 'This action will permanently remove the selected records from your workspace.',
    confirmText: 'Delete All',
    danger: true,
    onConfirm: () => {
      DB[entity] = DB[entity].filter(item => !ids.includes(item.id));
      st.selected.clear();
      saveDB();
      renderSidebar();
      renderCurrentView();
      showToast(`Deleted ${ids.length} item(s)`, 'info');
    }
  });
}

/* =========================================================================
   10. SLIDE-OVER DETAIL DRAWER
========================================================================= */
function openEntityDetail(entity, id) {
  const item = DB[entity]?.find(x => x.id === id);
  if (!item) return;

  const drawer = document.getElementById('detail-drawer');
  const title = item.title || item.name || item.applicant || 'Detail';
  const img = item.avatar || item.image || '';

  const metaRows = Object.entries(item)
    .filter(([k]) => !['id', 'avatar', 'image', 'notes', 'tagType', 'actionLabel', 'pinned'].includes(k))
    .map(([k, v]) => `
      <div class="flex items-center justify-between py-2.5 border-b border-slate-100 text-xs">
        <span class="text-slate-400 capitalize">${escapeHtml(k.replace(/([A-Z])/g, ' $1'))}</span>
        <span class="font-semibold text-slate-800 text-right">${escapeHtml(v)}</span>
      </div>
    `).join('');

  drawer.innerHTML = `
    <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <span class="px-2 py-0.5 rounded-full text-[10.5px] font-semibold uppercase bg-emerald-50 text-emerald-700">${escapeHtml(entity)}</span>
      </div>
      <button onclick="closeDetailDrawer()" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>
    <div class="flex-1 overflow-y-auto custom-scrollbar p-6">
      <div class="flex items-center gap-3.5 mb-5">
        ${img ? `<img src="${escapeHtml(img)}" onerror="imgFallback(this,'H')" class="w-14 h-14 rounded-2xl object-cover ring-2 ring-emerald-100 shrink-0" />` : ''}
        <div>
          <h3 class="text-base font-bold text-slate-900 leading-snug">${escapeHtml(title)}</h3>
          <p class="text-xs text-slate-400 mt-0.5">ID: ${escapeHtml(item.id)}</p>
        </div>
      </div>

      ${item.notes ? `
        <div class="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100 text-xs text-slate-700 leading-relaxed mb-5">
          <div class="font-semibold text-emerald-800 mb-1 flex items-center gap-1.5"><i data-lucide="sparkles" class="w-3.5 h-3.5"></i> Agent Context & Notes</div>
          ${escapeHtml(item.notes)}
        </div>
      ` : ''}

      <div class="mb-4">${metaRows}</div>
    </div>
    <div class="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
      <button onclick="closeDetailDrawer(); confirmDeleteItem('${entity}', '${id}')" class="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50">Delete</button>
      <div class="flex items-center gap-2">
        <button onclick="closeDetailDrawer(); openCrudModal('${entity}', '${id}')" class="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700">Edit</button>
        ${entity === 'approvals' && item.status === 'Pending' ? `
          <button onclick="quickApproveItem('${id}'); closeDetailDrawer();" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs">Approve Now</button>
        ` : ''}
      </div>
    </div>
  `;

  document.getElementById('detail-drawer-wrap').classList.remove('hidden');
  refreshIcons();
}

function closeDetailDrawer() {
  document.getElementById('detail-drawer-wrap').classList.add('hidden');
}

/* =========================================================================
   11. UNIVERSAL CRUD MODAL (CREATE & UPDATE WITH LIVE IMAGE PREVIEW)
========================================================================= */
const ENTITY_SCHEMAS = {
  approvals: [
    { name: 'title', label: 'Action Title', type: 'text', required: true },
    { name: 'agent', label: 'Agent', type: 'select', options: ['Maintenance agent', 'Leasing agent', 'Owner agent', 'Compliance agent'] },
    { name: 'location', label: 'Location / Unit', type: 'text', required: true },
    { name: 'tag', label: 'Policy Tag', type: 'text', default: 'Within policy' },
    { name: 'amount', label: 'Amount ($)', type: 'number', default: 0 },
    { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Approved', 'Rejected'] },
    { name: 'avatar', label: 'Thumbnail / Avatar URL', type: 'image', default: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=120&q=80' },
    { name: 'notes', label: 'Notes', type: 'textarea' }
  ],
  cases: [
    { name: 'code', label: 'Case Code', type: 'text', default: '#1048', required: true },
    { name: 'title', label: 'Case Title', type: 'text', required: true },
    { name: 'property', label: 'Property', type: 'text', default: 'Riverside Commons', required: true },
    { name: 'unit', label: 'Unit', type: 'text', default: 'Unit 4' },
    { name: 'agent', label: 'Assigned Agent', type: 'select', options: ['Maintenance agent', 'Leasing agent', 'Owner agent', 'Compliance agent'] },
    { name: 'priority', label: 'Priority', type: 'select', options: ['High', 'Medium', 'Low'] },
    { name: 'status', label: 'Status', type: 'select', options: ['Open', 'In Progress', 'Awaiting Approval', 'Resolved'] },
    { name: 'avatar', label: 'Photo URL', type: 'image', default: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=120&q=80' },
    { name: 'notes', label: 'Notes', type: 'textarea' }
  ],
  leasing: [
    { name: 'applicant', label: 'Applicant Name', type: 'text', required: true },
    { name: 'property', label: 'Property', type: 'text', default: 'Willow Park', required: true },
    { name: 'unit', label: 'Unit', type: 'text', default: 'Unit 4B' },
    { name: 'rent', label: 'Monthly Rent ($)', type: 'number', default: 2400 },
    { name: 'moveIn', label: 'Move-in Date', type: 'text', default: 'Nov 1, 2026' },
    { name: 'stage', label: 'Stage', type: 'select', options: ['Tour Scheduled', 'Under Review', 'Renewal Offered', 'Lease Signed'] },
    { name: 'avatar', label: 'Applicant Photo URL', type: 'image', default: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80' },
    { name: 'notes', label: 'Notes', type: 'textarea' }
  ],
  maintenance: [
    { name: 'title', label: 'Work Order Title', type: 'text', required: true },
    { name: 'property', label: 'Property', type: 'text', default: 'Riverside Commons', required: true },
    { name: 'unit', label: 'Unit', type: 'text', default: 'Unit 4' },
    { name: 'vendor', label: 'Vendor', type: 'text', default: 'Northside HVAC' },
    { name: 'cost', label: 'Estimated Cost ($)', type: 'number', default: 350 },
    { name: 'sla', label: 'SLA Status', type: 'select', options: ['On time', 'At risk', 'Late'] },
    { name: 'status', label: 'Work Order Status', type: 'select', options: ['Open', 'Pending Approval', 'Scheduled', 'In Progress', 'Completed'] },
    { name: 'avatar', label: 'Photo URL', type: 'image', default: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=120&q=80' },
    { name: 'notes', label: 'Notes', type: 'textarea' }
  ],
  properties: [
    { name: 'name', label: 'Property Name', type: 'text', required: true },
    { name: 'address', label: 'Address', type: 'text', required: true },
    { name: 'doors', label: 'Total Doors', type: 'number', default: 48, required: true },
    { name: 'occupied', label: 'Occupied Doors', type: 'number', default: 45, required: true },
    { name: 'onNotice', label: 'On Notice', type: 'number', default: 1 },
    { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Maintenance'] },
    { name: 'image', label: 'Property Cover Image URL', type: 'image', default: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80' },
    { name: 'notes', label: 'Notes', type: 'textarea' }
  ],
  owners: [
    { name: 'name', label: 'Owner Name', type: 'text', required: true },
    { name: 'email', label: 'Email', type: 'text', required: true },
    { name: 'propertiesCount', label: 'Properties Owned', type: 'number', default: 1 },
    { name: 'units', label: 'Total Units', type: 'number', default: 24 },
    { name: 'monthlyDisbursement', label: 'Monthly Disbursement ($)', type: 'number', default: 45000 },
    { name: 'reportStatus', label: 'Report Status', type: 'select', options: ['Ready to Send', 'Reviewing', 'Sent'] },
    { name: 'avatar', label: 'Owner Portrait URL', type: 'image', default: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80' },
    { name: 'notes', label: 'Notes', type: 'textarea' }
  ],
  policies: [
    { name: 'name', label: 'Policy Name', type: 'text', required: true },
    { name: 'agent', label: 'Agent', type: 'select', options: ['Maintenance Agent', 'Leasing Agent', 'Owner Agent', 'Compliance Agent'] },
    { name: 'threshold', label: 'Threshold / Condition', type: 'text', required: true },
    { name: 'action', label: 'Action', type: 'text', required: true },
    { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Paused'] }
  ]
};

function openCrudModal(entity, editId = null, prefill = {}) {
  const schema = ENTITY_SCHEMAS[entity];
  if (!schema) return;
  const existing = editId ? DB[entity].find(x => x.id === editId) : null;
  const modal = document.getElementById('crud-modal');

  modal.innerHTML = `
    <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
      <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit' : 'Create'} ${escapeHtml(entity.slice(0, -1))}</h3>
      <button onclick="closeCrudModal()" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>
    <form id="crud-form" onsubmit="submitCrudForm(event, '${entity}', '${editId || ''}')" class="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4">
      ${schema.map(f => {
        const val = existing ? (existing[f.name] ?? '') : (prefill[f.name] ?? f.default ?? '');
        if (f.type === 'select') {
          return `
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">${escapeHtml(f.label)}</label>
              <select name="${f.name}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-emerald-500">
                ${f.options.map(o => `<option value="${escapeHtml(o)}" ${val === o ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}
              </select>
            </div>
          `;
        }
        if (f.type === 'textarea') {
          return `
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">${escapeHtml(f.label)}</label>
              <textarea name="${f.name}" rows="3" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500">${escapeHtml(val)}</textarea>
            </div>
          `;
        }
        if (f.type === 'image') {
          return `
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">${escapeHtml(f.label)}</label>
              <div class="flex items-center gap-3">
                <img id="preview-${f.name}" src="${escapeHtml(val)}" onerror="imgFallback(this,'IMG')" class="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0" />
                <input type="url" name="${f.name}" value="${escapeHtml(val)}" oninput="document.getElementById('preview-${f.name}').src=this.value"
                       placeholder="https://images.unsplash.com/..." class="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500" />
              </div>
            </div>
          `;
        }
        return `
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">${escapeHtml(f.label)}${f.required ? ' *' : ''}</label>
            <input type="${f.type}" name="${f.name}" value="${escapeHtml(val)}" ${f.required ? 'required' : ''}
                   class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500" />
          </div>
        `;
      }).join('')}
    </form>
    <div class="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2 shrink-0">
      <button type="button" onclick="closeCrudModal()" class="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700">Cancel</button>
      <button type="submit" form="crud-form" class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs">${existing ? 'Save Changes' : 'Create Record'}</button>
    </div>
  `;

  document.getElementById('crud-modal-wrap').classList.remove('hidden');
  refreshIcons();
}

function submitCrudForm(e, entity, editId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const schema = ENTITY_SCHEMAS[entity];
  const payload = {};
  schema.forEach(f => {
    const raw = fd.get(f.name);
    payload[f.name] = f.type === 'number' ? Number(raw || 0) : String(raw || '').trim();
  });

  if (entity === 'properties') {
    payload.vacant = Math.max(0, payload.doors - payload.occupied - payload.onNotice);
    payload.manager = 'Dana Whitaker';
  }
  if (entity === 'approvals') {
    payload.tagType = payload.tag.toLowerCase().includes('within') ? 'emerald' : 'amber';
    payload.actionLabel = payload.tagType === 'emerald' ? 'Approve' : 'Review';
    payload.timeAgo = 'Just now';
  }
  if (entity === 'cases') payload.updated = 'Just now';
  if (entity === 'maintenance') payload.scheduled = 'Today';

  if (editId) {
    const idx = DB[entity].findIndex(x => x.id === editId);
    if (idx !== -1) DB[entity][idx] = { ...DB[entity][idx], ...payload };
    showToast('Record updated successfully', 'success');
  } else {
    DB[entity].unshift({ id: uid(entity.slice(0, 3)), ...payload });
    showToast('New record created', 'success');
  }

  saveDB();
  closeCrudModal();
  renderSidebar();
  renderCurrentView();
}

function closeCrudModal() {
  document.getElementById('crud-modal-wrap').classList.add('hidden');
}

/* =========================================================================
   12. CONFIRMATION MODAL, RESET & EXPORT
========================================================================= */
let pendingConfirmAction = null;
function openConfirmModal({ title, message, confirmText = 'Confirm', danger = false, onConfirm }) {
  pendingConfirmAction = onConfirm;
  document.getElementById('confirm-modal').innerHTML = `
    <div class="w-11 h-11 rounded-2xl ${danger ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'} flex items-center justify-center mb-3.5">
      <i data-lucide="${danger ? 'trash-2' : 'alert-triangle'}" class="w-5 h-5"></i>
    </div>
    <h3 class="text-base font-bold text-slate-900">${escapeHtml(title)}</h3>
    <p class="text-xs text-slate-500 mt-1.5 leading-relaxed">${escapeHtml(message)}</p>
    <div class="flex items-center justify-end gap-2 mt-6">
      <button onclick="closeConfirmModal()" class="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700">Cancel</button>
      <button onclick="executeConfirmModal()" class="px-4 py-2 rounded-xl ${danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-amber-500 hover:bg-amber-600'} text-white text-xs font-semibold shadow-xs">${escapeHtml(confirmText)}</button>
    </div>
  `;
  document.getElementById('confirm-modal-wrap').classList.remove('hidden');
  refreshIcons();
}

function executeConfirmModal() {
  if (pendingConfirmAction) pendingConfirmAction();
  closeConfirmModal();
}

function closeConfirmModal() {
  document.getElementById('confirm-modal-wrap').classList.add('hidden');
  pendingConfirmAction = null;
}

function confirmDeleteItem(entity, id) {
  openConfirmModal({
    title: 'Delete this record?',
    message: 'This item will be permanently removed and dashboard metrics will recalculate immediately.',
    confirmText: 'Delete',
    danger: true,
    onConfirm: () => {
      DB[entity] = DB[entity].filter(x => x.id !== id);
      saveDB();
      renderSidebar();
      renderCurrentView();
      showToast('Record deleted', 'info');
    }
  });
}

function confirmResetDefault() {
  openConfirmModal({
    title: 'Reset all data to default?',
    message: 'This clears your localStorage edits and restores the clean seeded Heroes Property Group dataset.',
    confirmText: 'Reset Default',
    danger: false,
    onConfirm: () => {
      localStorage.removeItem(STORAGE_KEY);
      DB = getDefaultData();
      saveDB();
      renderSidebar();
      renderCurrentView();
      showToast('Workspace reset to default dataset', 'success');
    }
  });
}

function exportDataBackup() {
  const blob = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'heroes-property-group-backup.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('JSON backup downloaded', 'success');
}

/* =========================================================================
   13. COMMAND PALETTE (⌘K / Ctrl+K)
========================================================================= */
function openCommandPalette() {
  document.getElementById('cmd-modal-wrap').classList.remove('hidden');
  const input = document.getElementById('cmd-input');
  input.value = '';
  renderCommandResults('');
  setTimeout(() => input.focus(), 40);
}

function closeCommandPalette() {
  document.getElementById('cmd-modal-wrap').classList.add('hidden');
}

function renderCommandResults(query) {
  const q = query.trim().toLowerCase();
  const results = [];

  const navPages = [
    { label: 'Today Dashboard', sub: 'Overview & Overnight Briefing', action: () => navigateTo('today'), icon: 'layout-grid' },
    { label: 'Approvals Queue', sub: 'Pending agent decisions', action: () => navigateTo('approvals'), icon: 'check-circle-2' },
    { label: 'Maintenance Work Orders', sub: 'SLA tracking & vendors', action: () => navigateTo('maintenance'), icon: 'wrench' },
    { label: 'Properties Portfolio', sub: '420 doors across portfolio', action: () => navigateTo('properties'), icon: 'building-2' },
  ];
  navPages.forEach(p => {
    if (!q || p.label.toLowerCase().includes(q) || p.sub.toLowerCase().includes(q)) results.push(p);
  });

  DB.properties.forEach(p => {
    if (!q || p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q)) {
      results.push({ label: p.name, sub: `Property · ${p.doors} doors`, action: () => navigateTo(`property:${p.id}`), icon: 'building-2' });
    }
  });

  DB.approvals.slice(0, 5).forEach(a => {
    if (q && a.title.toLowerCase().includes(q)) {
      results.push({ label: a.title, sub: `Approval · ${a.location}`, action: () => openEntityDetail('approvals', a.id), icon: 'sparkles' });
    }
  });

  const el = document.getElementById('cmd-results');
  if (!results.length) {
    el.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">No matches for "${escapeHtml(query)}"</div>`;
    return;
  }

  window._cmdActions = results.map(r => r.action);
  el.innerHTML = results.slice(0, 8).map((r, i) => `
    <button onclick="closeCommandPalette(); window._cmdActions[${i}]();" class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50 text-left transition-colors">
      <div class="w-8 h-8 rounded-lg bg-slate-100 text-emerald-700 flex items-center justify-center shrink-0">
        <i data-lucide="${r.icon}" class="w-4 h-4"></i>
      </div>
      <div class="min-w-0">
        <div class="text-xs font-semibold text-slate-800 truncate">${escapeHtml(r.label)}</div>
        <div class="text-[11px] text-slate-400 truncate">${escapeHtml(r.sub)}</div>
      </div>
    </button>
  `).join('');
  refreshIcons();
}

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openCommandPalette();
  } else if (e.key === 'Escape') {
    closeCommandPalette();
    closeCrudModal();
    closeDetailDrawer();
    closeConfirmModal();
  }
});

/* =========================================================================
   14. STACKED TOAST NOTIFICATION SYSTEM
========================================================================= */
function showToast(message, type = 'success', undoFn = null) {
  const wrap = document.getElementById('toast-container');
  const id = uid('toast');
  const icon = type === 'success' ? 'check-circle-2' : 'info';
  const color = type === 'success' ? 'text-emerald-400' : 'text-amber-400';

  const div = document.createElement('div');
  div.id = id;
  div.className = 'pointer-events-auto bg-[#042420] text-white border border-white/10 shadow-xl rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs modal-enter';
  div.innerHTML = `
    <div class="flex items-center gap-2.5 min-w-0">
      <i data-lucide="${icon}" class="w-4 h-4 ${color} shrink-0"></i>
      <span class="truncate font-medium">${escapeHtml(message)}</span>
    </div>
    ${undoFn ? `<button id="${id}-undo" class="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-amber-300 font-semibold shrink-0">Undo</button>` : ''}
  `;
  wrap.appendChild(div);
  refreshIcons();

  if (undoFn) {
    document.getElementById(`${id}-undo`).onclick = () => {
      undoFn();
      div.remove();
    };
  }
  setTimeout(() => {
    if (div.parentNode) div.remove();
  }, 4200);
}

/* =========================================================================
   15. BOOTSTRAP APP
========================================================================= */
// The HTML shell and generated view markup share these event handlers.
Object.assign(window, {
  bulkApproveSelected,
  bulkDeleteSelected,
  clearTableSelection,
  closeCommandPalette,
  closeConfirmModal,
  closeCrudModal,
  closeDetailDrawer,
  confirmDeleteItem,
  confirmResetDefault,
  cycleEntityStatus,
  executeConfirmModal,
  exportDataBackup,
  imgFallback,
  markAllNotificationsRead,
  navigateTo,
  openCommandPalette,
  openCrudModal,
  openEntityDetail,
  openNotification,
  quickApproveItem,
  renderCommandResults,
  saveSettingsForm,
  setPropertiesViewMode,
  submitCrudForm,
  toggleAgent,
  toggleMobileSidebar,
  toggleNotifications,
  toggleProfilePopover,
  toggleRowSelect,
  toggleSelectAllPage,
  updateBarTooltip,
  updateLeadTooltip,
  updateTableState,
});

document.querySelectorAll('[data-avatar-src]').forEach(img => {
  img.onerror = () => imgFallback(img, img.dataset.initials);
  img.src = img.dataset.avatarSrc;
});
renderSidebar();
renderCurrentView();
