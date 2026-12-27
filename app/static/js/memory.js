// Memory drawer: fetch, pinning, date grouping.
export const memoryMethods = {
    async openMemory() {
      this.showMemory = true;
      const petId = this.pet?.id;
      try {
        const r = await fetch(`/api/memory${this._petQs()}`, { credentials: "same-origin" });
        if (!r.ok) return;
        const mem = await r.json();
        if (this.pet?.id === petId) this.memory = mem;
      } catch (_) { /* */ }
    },

    async pinNote(note) {
      if (!note?.event_id) return;
      const petId = this.pet?.id;
      try {
        const r = await fetch(`/api/memory/pin${this._petQs()}`, {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event_id: note.event_id }),
        });
        if (!r.ok || this.pet?.id !== petId) return;
        const kept = await r.json();
        this.pinnedEventIds = [...this.pinnedEventIds, note.event_id];
        this.railKept = { id: kept.id, day: this._localDay() };
        await this._woolLoadShelf();
      } catch (_) { /* */ }
    },

    memoryDaysLine() {
      if (!this.memory?.adopted_at) return "a while";
      const days = Math.floor((Date.now() - new Date(this.memory.adopted_at).getTime()) / (24 * 60 * 60 * 1000));
      if (days <= 0) return "today";
      if (days === 1) return "1 day";
      return `${days} days`;
    },

    _localDay(now = new Date()) {
      return Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
    },

    // One kept moment for the rail, turning over once a day so older ones
    // resurface; a moment kept by hand leads for the rest of its day. Null
    // until something has been kept (the rail then falls back to its still
    // copy); guests never load memory at all.
    railMemory() {
      const moments = this.memory?.moments || [];
      if (this.guest || !moments.length) return null;
      const now = new Date();
      const day = this._localDay(now);
      const moment = (this.railKept?.day === day && moments.find((m) => m.id === this.railKept.id))
        || moments[day % moments.length];
      const kept = new Date(moment.created_at);
      const age = Math.floor((now - kept) / 86400000);
      const when = !Number.isFinite(age) ? "kept"
        : age <= 0 ? "kept today"
        : age === 1 ? "kept yesterday"
        : age < 7 ? "kept earlier this week"
        : `kept ${kept.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }).toLowerCase()}`;
      return { fragment: moment.fragment, when: `${when} · in the room journal` };
    },

    groupedMemoryMoments() {
      const moments = (this.memory?.moments || []).slice();
      if (!moments.length) return [];
      const now = new Date();
      const groups = { today: [], yesterday: [], earlier_week: [], earlier: [] };
      for (const m of moments) {
        const d = new Date(m.created_at);
        const diffDays = Math.floor((now - d) / (24 * 60 * 60 * 1000));
        if (diffDays === 0) groups.today.push(m);
        else if (diffDays === 1) groups.yesterday.push(m);
        else if (diffDays < 7) groups.earlier_week.push(m);
        else groups.earlier.push(m);
      }
      const labeled = [
        { label: "today", items: groups.today },
        { label: "yesterday", items: groups.yesterday },
        { label: "earlier this week", items: groups.earlier_week },
        { label: "earlier", items: groups.earlier },
      ].filter((g) => g.items.length);
      return labeled;
    },
};
