// Ambient UI: onboarding narration, bookmark ack, hold-to-confirm, clipboard.
export const uiMethods = {
    _guestToast() {
      // The one line a guest ever hears back from the room.
      const name = this.pet?.name || "the pet";
      this._woolSay?.(`${name} noticed you.`, 2200);
      this.guestNoticeFlash = false;
      clearTimeout(this._guestNoticeTimer);
      requestAnimationFrame(() => (this.guestNoticeFlash = true));
      this._guestNoticeTimer = setTimeout(() => (this.guestNoticeFlash = false), 900);
    },

    syncLayer(layer, open) {
      if (open === !!layer.returnFocus) return;
      if (open) {
        layer.returnFocus = document.activeElement;
        this.$nextTick(() => requestAnimationFrame(() => {
          if (layer.returnFocus) layer.querySelector("button").focus({ preventScroll: true });
        }));
      }
      for (let node = layer; node !== this.$root; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
          if (sibling !== node && !sibling.matches(".drawer-backdrop")) sibling.inert = open;
        }
      }
      if (!open) {
        const opener = layer.returnFocus;
        layer.returnFocus = null;
        this.$nextTick(() => {
          const target = opener?.getClientRects().length && opener !== document.body
            ? opener : document.querySelector('[aria-controls="room-journal"]');
          target?.focus({ preventScroll: true });
        });
      }
    },

    // Escape closes what is layered over the room first; with nothing
    // layered, it puts an opened note away.
    closeLayers() {
      const layered = this.showMemory || this.showSettings || this.showComposer;
      this.showMemory = false;
      this.showSettings = false;
      this.showComposer = false;
      if (!layered) this.woolNoteDismiss?.();
    },

    cycleLayer(event) {
      const controls = [...event.currentTarget.querySelectorAll("button:enabled, a[href], input:enabled")]
        .filter((el) => el.getClientRects().length);
      const i = controls.indexOf(document.activeElement);
      controls[(i + (event.shiftKey ? -1 : 1) + controls.length) % controls.length]?.focus();
    },

    _maybeStartOnboarding() {
      if (this.guest) return; // the narration is for the humans whose room it is
      let seen = false;
      try { seen = localStorage.getItem("woolroom_onboarded") === "1"; } catch (_) {}
      if (seen) return;
      // Wait a beat so the cat paints first — narration over a black box
      // would feel like a tutorial. Narration over the cat feels like room
      // settling-in.
      setTimeout(() => {
        if (this.view !== "scene" || !this.onboardingLines.length
            || this.showMemory || this.showSettings || this.showCeremony || this.showComposer) return;
        this.onboardingStep = 1;
        this._advanceOnboarding();
      }, 2000);
    },

    _advanceOnboarding() {
      this._onboardingTimer = setTimeout(() => {
        if (this.onboardingStep >= this.onboardingLines.length) {
          this.onboardingStep = 0;
          try { localStorage.setItem("woolroom_onboarded", "1"); } catch (_) {}
          return;
        }
        this.onboardingStep += 1;
        this._advanceOnboarding();
      }, 4500);
    },

    dismissOnboarding() {
      clearTimeout(this._onboardingTimer);
      this.onboardingStep = 0;
      try { localStorage.setItem("woolroom_onboarded", "1"); } catch (_) {}
    },

    acknowledgeBookmark() {
      this.bookmarkAcknowledged = true;
      try { localStorage.setItem("woolroom_bookmark_ack", "1"); } catch (_) { /* */ }
    },

    async revealRecovery() {
      if (!this.recoveryUrl) await this.loadRecoveryUrl();
      this.showRecovery = true;
    },
    // Hold-to-confirm: ~1.5s press to fire a destructive action.
    // The CSS .danger-hold::before fill-bar provides the visible feedback.
    startHold(action) {
      this.cancelHold();
      this.holdingAction = action;
      this._holdTimer = setTimeout(() => {
        const fired = this.holdingAction;
        this.holdingAction = null;
        if (fired === "logout") this.logout();
        else if (fired === "lock") this.lockSite();
      }, 1500);
    },

    cancelHold() {
      if (this._holdTimer) clearTimeout(this._holdTimer);
      this._holdTimer = null;
      this.holdingAction = null;
    },

    copy(text) {
      if (!text) return;
      navigator.clipboard.writeText(text).catch(() => {});
      this.status = "copied.";
      setTimeout(() => (this.status = ""), 1500);
    },

    copyInvite() {
      this.copy(this.inviteUrl);
      this.inviteCopied = true;
      clearTimeout(this._inviteCopiedTimer);
      this._inviteCopiedTimer = setTimeout(() => (this.inviteCopied = false), 2600);
    },
};
