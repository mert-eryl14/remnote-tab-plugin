// plugin.js
async function onActivate(plugin) {
  // Erstellt das Haupt-Container-Element für die Tabs
  const tabsContainer = document.createElement('div');
  tabsContainer.className = 'tabs-container';
  plugin.widget.parentElement.appendChild(tabsContainer);

  let tabs = [];
  let activeTabId = null;

  // --- HILFSFUNKTIONEN ---

  // Speichert den aktuellen Zustand der Tabs
  const saveState = async () => {
    await plugin.storage.setSynced('tabs', tabs);
    await plugin.storage.setSynced('activeTabId', activeTabId);
  };

  // Rendert die Tabs neu
  const renderTabs = () => {
    tabsContainer.innerHTML = ''; // Leert den Container

    tabs.forEach(tab => {
      const tabEl = document.createElement('div');
      tabEl.className = `tab ${tab.id === activeTabId ? 'active' : ''}`;
      tabEl.title = tab.name;
      tabEl.addEventListener('click', () => switchTab(tab.id));

      const nameEl = document.createElement('span');
      nameEl.className = 'tab-name';
      nameEl.textContent = tab.name;
      tabEl.appendChild(nameEl);

      const closeBtn = document.createElement('button');
      closeBtn.className = 'close-tab-btn';
      closeBtn.innerHTML = '&times;';
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTab(tab.id);
      });
      tabEl.appendChild(closeBtn);
      tabsContainer.appendChild(tabEl);
    });

    // Fügt den "Neuen Tab"-Button hinzu
    const addBtn = document.createElement('button');
    addBtn.className = 'add-tab-btn';
    addBtn.textContent = '+';
    addBtn.title = 'Aktuelles Rem als Tab hinzufügen';
    addBtn.addEventListener('click', handleAddNewTab);
    tabsContainer.appendChild(addBtn);
  };
  
  // --- LOGIK-FUNKTIONEN ---

  const addTab = async (remId, remName) => {
    if (tabs.some(tab => tab.id === remId)) {
      await switchTab(remId);
      return;
    }
    tabs.push({ id: remId, name: remName });
    activeTabId = remId;
    await plugin.window.openRem(remId);
    await saveState();
    renderTabs();
  };

  const handleAddNewTab = async () => {
    const focusedRem = await plugin.focus.getFocusedRem();
    if (focusedRem?._id) {
      const remData = await plugin.rem.get(focusedRem._id);
      const remName = remData?.text?.join(' ') || 'Unbenannt';
      await addTab(focusedRem._id, remName);
    }
  };

  const switchTab = async (tabId) => {
    activeTabId = tabId;
    await plugin.window.openRem(tabId);
    await saveState();
    renderTabs();
  };

  const closeTab = async (tabIdToClose) => {
    const tabIndex = tabs.findIndex(tab => tab.id === tabIdToClose);
    if (tabIndex === -1) return;

    // Filtert den zu schließenden Tab heraus
    tabs = tabs.filter(tab => tab.id !== tabIdToClose);
    
    // Wenn der aktive Tab geschlossen wurde, einen neuen aktiven Tab bestimmen
    if (activeTabId === tabIdToClose) {
      let nextActiveId = null;
      if (tabs.length > 0) {
        nextActiveId = tabs[tabIndex - 1]?.id || tabs[tabIndex]?.id || tabs[0].id;
      }
      activeTabId = nextActiveId;
      if (nextActiveId) {
        await plugin.window.openRem(nextActiveId);
      }
    }
    
    await saveState();
    renderTabs();
  };
  
  // --- INITIALISIERUNG ---

  // Lädt gespeicherte Tabs beim Start
  const loadState = async () => {
    const savedTabs = await plugin.storage.getSynced('tabs');
    const savedActiveTab = await plugin.storage.getSynced('activeTabId');
    if (savedTabs && savedTabs.length > 0) {
      tabs = savedTabs;
      activeTabId = savedActiveTab || tabs[0].id;
    }
    renderTabs();
  };

  await loadState();
}

function onDeactivate(plugin) {
  // Hier könnte man Aufräumarbeiten durchführen, falls nötig
}

// Registriert das Plugin bei Remnote
plugin.events.on(window.RemNoteAPI.Events.PluginActivated, onActivate);
plugin.events.on(window.RemNoteAPI.Events.PluginDeactivated, onDeactivate);
