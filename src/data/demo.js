export function getDefaultData() {
  return {
    settings: {
      brandName: 'Heroes',
      brandSub: 'Heroes Property Group',
      syncInterval: 'Every 5 minutes',
      autoApproveWithinPolicy: false,
      emailDigest: true,
      smsUrgentAlerts: true,
    },
    notifications: [
      { id: 'n1', title: 'Northside HVAC dispatched', desc: 'Technician en route to Riverside Commons, Unit 4 (Case #1047).', time: '4m ago', unread: true, target: 'cases' },
      { id: 'n2', title: 'Maya Chen replied to tour invite', desc: 'Leasing agent drafted Saturday 11:00 AM confirmation.', time: '11m ago', unread: true, target: 'approvals' },
      { id: 'n3', title: 'Robert Hale opened $640 request', desc: 'Owner viewed repair estimate at 9:02 AM.', time: '22m ago', unread: true, target: 'owners' },
    ],
    approvals: [
      {
        id: 'apr_1',
        title: 'Dispatch plumber for a $640 repair',
        agent: 'Maintenance agent',
        location: '214 Elm St, Unit 2',
        property: 'Willow Park',
        tag: 'Over owner limit',
        tagType: 'amber',
        timeAgo: '12 min',
        actionLabel: 'Review',
        status: 'Pending',
        amount: 640,
        avatar: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=120&q=80',
        notes: 'Main kitchen pipe leak reported by tenant. Exceeds $500 owner auto-approval threshold by $140. Quote attached from Apex Plumbing.'
      },
      {
        id: 'apr_2',
        title: "Reply to Maya and book Saturday's tour",
        agent: 'Leasing agent',
        location: '1120 Oak St, Unit 4B',
        property: 'Willow Park',
        tag: 'Within policy',
        tagType: 'emerald',
        timeAgo: '3 min',
        actionLabel: 'Approve',
        status: 'Pending',
        amount: 0,
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80',
        notes: 'Pre-qualified prospect (credit 740+, 3.4x income). Drafted reply confirms Saturday 11:00 AM self-guided smart lock tour.'
      },
      {
        id: 'apr_3',
        title: 'Send Robert Hale his September update',
        agent: 'Owner agent',
        location: '2 properties, 13 units',
        property: 'Riverside Commons',
        tag: 'Within policy',
        tagType: 'emerald',
        timeAgo: '25 min',
        actionLabel: 'Approve',
        status: 'Pending',
        amount: 0,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
        notes: 'Monthly owner packet includes 98.4% rent collection, $1,240 maintenance summary, and Q4 renewal forecast.'
      },
      {
        id: 'apr_4',
        title: 'Offer renewal at current rent',
        agent: 'Leasing agent',
        location: 'Riverside Commons, Unit 12C',
        property: 'Riverside Commons',
        tag: 'Rent decision',
        tagType: 'amber',
        timeAgo: '1 h',
        actionLabel: 'Review',
        status: 'Pending',
        amount: 2450,
        avatar: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=120&q=80',
        notes: '3-year tenant with zero late payments. Market comp suggests +3%, but flat $2,450/mo avoids $1,800 turnover cost.'
      },
      {
        id: 'apr_5',
        title: 'Send 24 hour entry notice',
        agent: 'Maintenance agent',
        location: '88 Pine Ave, Unit 7A',
        property: 'Eastgate Lofts',
        tag: 'Legal notice',
        tagType: 'yellow',
        timeAgo: '2 h',
        actionLabel: 'Review',
        status: 'Pending',
        amount: 0,
        avatar: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=120&q=80',
        notes: 'Statutory 24-hour notice required for annual fire sprinkler inspection scheduled Thursday 10:00 AM.'
      },
      {
        id: 'apr_6',
        title: 'Approve $320 landscaping invoice',
        agent: 'Maintenance agent',
        location: 'Eastgate Lofts, Courtyard',
        property: 'Eastgate Lofts',
        tag: 'Within policy',
        tagType: 'emerald',
        timeAgo: '3 h',
        actionLabel: 'Approve',
        status: 'Pending',
        amount: 320,
        avatar: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=120&q=80',
        notes: 'Bi-weekly groundskeeping and autumn leaf clearance verified with completion photos.'
      },
      {
        id: 'apr_7',
        title: 'Send welcome packet to Amara Okafor',
        agent: 'Leasing agent',
        location: 'Riverside Commons, Unit 9',
        property: 'Riverside Commons',
        tag: 'Within policy',
        tagType: 'emerald',
        timeAgo: '5 h',
        actionLabel: 'Approve',
        status: 'Approved',
        amount: 0,
        avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=120&q=80',
        notes: 'Move-in checklist, utility setup guide, and smart lock code sent automatically.'
      }
    ],
    cases: [
      { id: 'case_1047', code: '#1047', title: 'HVAC cooling failure — Riverside Unit 4', property: 'Riverside Commons', unit: 'Unit 4', agent: 'Maintenance agent', priority: 'High', status: 'In Progress', updated: '9:00 AM', avatar: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=120&q=80', notes: 'Northside HVAC technician dispatched and arriving at 9:00 AM.' },
      { id: 'case_1046', code: '#1046', title: 'Kitchen sink pipe leak ($640 quote)', property: 'Willow Park', unit: 'Unit 2', agent: 'Maintenance agent', priority: 'High', status: 'Awaiting Approval', updated: '8:48 AM', avatar: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=120&q=80', notes: 'Waiting on owner threshold override from Dana.' },
      { id: 'case_1045', code: '#1045', title: 'Saturday tour scheduling — Maya Chen', property: 'Willow Park', unit: 'Unit 4B', agent: 'Leasing agent', priority: 'Medium', status: 'Open', updated: '8:35 AM', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80', notes: 'Drafted confirmation email ready for 1-click send.' },
      { id: 'case_1044', code: '#1044', title: 'Lease renewal negotiation — Unit 12C', property: 'Riverside Commons', unit: 'Unit 12C', agent: 'Leasing agent', priority: 'Medium', status: 'Open', updated: '8:10 AM', avatar: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=120&q=80', notes: 'Evaluating flat-rent renewal vs +3% market adjustment.' },
      { id: 'case_1043', code: '#1043', title: '24h entry notice for sprinkler check', property: 'Eastgate Lofts', unit: 'Unit 7A', agent: 'Compliance agent', priority: 'Low', status: 'Open', updated: '7:40 AM', avatar: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=120&q=80', notes: 'Requires legal notice sign-off before automated SMS/email delivery.' },
      { id: 'case_1042', code: '#1042', title: 'Garage gate keyfob replacement', property: 'Eastgate Lofts', unit: 'Unit 3D', agent: 'Maintenance agent', priority: 'Low', status: 'Resolved', updated: 'Yesterday', avatar: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=120&q=80', notes: 'New RFID fob programmed and left in tenant parcel locker.' }
    ],
    leasing: [
      { id: 'ls_1', applicant: 'Maya Chen', property: 'Willow Park', unit: 'Unit 4B', rent: 2350, stage: 'Tour Scheduled', moveIn: 'Nov 1, 2026', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80', notes: 'Requested Saturday 11:00 AM tour. Strong income verification.' },
      { id: 'ls_2', applicant: 'Ava Thompson', property: 'Willow Park', unit: 'Unit 2A', rent: 2150, stage: 'Tour Scheduled', moveIn: 'Nov 15, 2026', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80', notes: 'Today 10:30 AM in-person tour with Leasing Agent.' },
      { id: 'ls_3', applicant: 'Amara Okafor', property: 'Riverside Commons', unit: 'Unit 9', rent: 2680, stage: 'Lease Signed', moveIn: 'Oct 20, 2026', avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=120&q=80', notes: 'Signing final addendum today at 3:00 PM.' },
      { id: 'ls_4', applicant: 'Daniel Park', property: 'Riverside Commons', unit: 'Unit 12C', rent: 2450, stage: 'Renewal Offered', moveIn: 'Current Tenant', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80', notes: '12-month renewal at current rate pending manager approval.' },
      { id: 'ls_5', applicant: 'Sofia Morales', property: 'Eastgate Lofts', unit: 'Unit 5F', rent: 2890, stage: 'Under Review', moveIn: 'Nov 1, 2026', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80', notes: 'Background check cleared; awaiting previous landlord reference.' },
      { id: 'ls_6', applicant: 'Liam O’Connor', property: 'Eastgate Lofts', unit: 'Unit 8B', rent: 2750, stage: 'Tour Scheduled', moveIn: 'Dec 1, 2026', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=120&q=80', notes: 'Virtual walkthrough booked for Friday 2:00 PM.' }
    ],
    // Maintenance items + baseline historical completed (38 on time) so default SLA = 41 on time, 4 at risk, 3 late (86% on time)
    maintenanceBaseline: { onTime: 38, atRisk: 2, late: 2 },
    maintenance: [
      { id: 'mnt_1', title: 'Northside HVAC Compressor Repair', property: 'Riverside Commons', unit: 'Unit 4', vendor: 'Northside HVAC', cost: 480, sla: 'On time', status: 'In Progress', scheduled: 'Today, 9:00 AM', avatar: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=120&q=80', notes: 'Technician arriving at 9:00 AM. Covered under service contract.' },
      { id: 'mnt_2', title: 'Under-sink Main Valve Leak', property: 'Willow Park', unit: 'Unit 2', vendor: 'Apex Plumbing', cost: 640, sla: 'At risk', status: 'Pending Approval', scheduled: 'Today, 1:00 PM', avatar: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=120&q=80', notes: 'Over $500 owner limit; awaiting Dana approval.' },
      { id: 'mnt_3', title: 'Annual Fire Sprinkler Inspection', property: 'Eastgate Lofts', unit: 'Unit 7A', vendor: 'SafeGuard Fire', cost: 190, sla: 'On time', status: 'Scheduled', scheduled: 'Tomorrow, 10:00 AM', avatar: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=120&q=80', notes: '24-hour entry notice drafted.' },
      { id: 'mnt_4', title: 'Balcony Door Seal Replacement', property: 'Willow Park', unit: 'Unit 14A', vendor: 'Metro Glass', cost: 310, sla: 'At risk', status: 'Open', scheduled: 'Oct 15', avatar: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=120&q=80', notes: 'Parts backordered 24h; vendor notified.' },
      { id: 'mnt_5', title: 'Lobby Smart Intercom Calibration', property: 'Riverside Commons', unit: 'Lobby', vendor: 'SecureTech', cost: 225, sla: 'On time', status: 'Completed', scheduled: 'Oct 13', avatar: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=120&q=80', notes: 'Firmware updated and verified.' },
      { id: 'mnt_6', title: 'Roofline Gutter Clearing', property: 'Eastgate Lofts', unit: 'Roof', vendor: 'Summit Exteriors', cost: 420, sla: 'Late', status: 'Open', scheduled: 'Oct 11', avatar: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=120&q=80', notes: 'Delayed due to rain; rescheduled for tomorrow morning.' }
    ],
    // Properties total = 420 doors (403 occupied, 6 on notice, 11 vacant => 96% occupied!)
    properties: [
      { id: 'prop_1', name: 'Riverside Commons', address: '400 Riverside Dr', doors: 12, occupied: 11, onNotice: 0, vacant: 1, pinned: true, status: 'Active', manager: 'Dana Whitaker', image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80', notes: 'Boutique waterfront apartments with high renewal rate.' },
      { id: 'prop_2', name: 'Willow Park', address: '1120 Oak St', doors: 96, occupied: 92, onNotice: 2, vacant: 2, pinned: true, status: 'Active', manager: 'Dana Whitaker', image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80', notes: 'Garden-style mid-rise complex with newly renovated courtyard.' },
      { id: 'prop_3', name: 'Eastgate Lofts', address: '88 Pine Ave', doors: 64, occupied: 61, onNotice: 1, vacant: 2, pinned: true, status: 'Active', manager: 'Dana Whitaker', image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80', notes: 'Modern industrial lofts near transit hub.' },
      { id: 'prop_4', name: 'Harborview Terrace', address: '910 Marina Blvd', doors: 128, occupied: 124, onNotice: 2, vacant: 2, pinned: false, status: 'Active', manager: 'Marcus Vance', image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=600&q=80', notes: 'Class-A residential tower with rooftop amenity deck.' },
      { id: 'prop_5', name: 'Cedar Ridge Townhomes', address: '214 Elm St', doors: 120, occupied: 115, onNotice: 1, vacant: 4, pinned: false, status: 'Active', manager: 'Marcus Vance', image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80', notes: 'Family-friendly townhome community with private garages.' }
    ],
    owners: [
      { id: 'own_1', name: 'Robert Hale', email: 'robert.hale@example.com', propertiesCount: 2, units: 13, monthlyDisbursement: 28400, reportStatus: 'Ready to Send', status: 'Active', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80', notes: 'Opened $640 repair request at 9:02 AM. Prefers monthly summary on the 14th.' },
      { id: 'own_2', name: 'Elena Rostova', email: 'elena@example.com', propertiesCount: 1, units: 96, monthlyDisbursement: 194200, reportStatus: 'Sent', status: 'Active', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=120&q=80', notes: 'Primary owner of Willow Park. Auto-approves repairs under $750.' },
      { id: 'own_3', name: 'Marcus Sterling', email: 'm.sterling@example.com', propertiesCount: 1, units: 64, monthlyDisbursement: 142800, reportStatus: 'Sent', status: 'Active', avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=120&q=80', notes: 'Focused on Q4 occupancy retention at Eastgate Lofts.' },
      { id: 'own_4', name: 'Priya Nair', email: 'priya@example.com', propertiesCount: 2, units: 248, monthlyDisbursement: 486500, reportStatus: 'Reviewing', status: 'Active', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=120&q=80', notes: 'Institutional partner for Harborview & Cedar Ridge.' }
    ],
    agents: [
      { id: 'ag_1', name: 'Maintenance Agent', role: 'Triage, vendor dispatch & SLA tracking', active: true, tasks7d: 48, accuracy: '94%', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80' },
      { id: 'ag_2', name: 'Leasing Agent', role: 'Lead replies, tour booking & renewals', active: true, tasks7d: 41, accuracy: '96%', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80' },
      { id: 'ag_3', name: 'Owner Agent', role: 'Monthly statements & owner approvals', active: true, tasks7d: 23, accuracy: '98%', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=120&q=80' },
      { id: 'ag_4', name: 'Compliance Agent', role: 'Legal notices, 24h entry & local ordinances', active: true, tasks7d: 16, accuracy: '100%', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80' }
    ],
    policies: [
      { id: 'pol_1', name: 'Maintenance Auto-Dispatch Limit', agent: 'Maintenance Agent', threshold: '$500 per work order', action: 'Require Manager Approval', status: 'Active' },
      { id: 'pol_2', name: 'Lead First-Reply SLA', agent: 'Leasing Agent', threshold: '< 5 minutes', action: 'Auto-draft & Queue', status: 'Active' },
      { id: 'pol_3', name: 'Statutory Entry Notice', agent: 'Compliance Agent', threshold: '24 hours minimum', action: 'Require Legal Sign-off', status: 'Active' },
      { id: 'pol_4', name: 'Flat-Rent Renewal Offer', agent: 'Leasing Agent', threshold: 'Tenure >= 24 months', action: 'Flag for Rent Decision', status: 'Active' },
      { id: 'pol_5', name: 'Monthly Owner Statement', agent: 'Owner Agent', threshold: '14th of each month', action: 'Draft & Await Approval', status: 'Active' }
    ]
  };
}
