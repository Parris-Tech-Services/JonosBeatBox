#!/usr/bin/python3
import gi, signal, sys, subprocess
gi.require_version('Gtk', '3.0')
from gi.repository import Gtk, Gdk, GLib, GdkPixbuf

BG = '/opt/jonos-beatbox/wallpaper.png'
W, H = 1600, 900

class Splash(Gtk.Window):
    def __init__(self):
        super().__init__(type=Gtk.WindowType.TOPLEVEL)
        self.set_decorated(False)
        self.set_keep_above(True)
        self.set_skip_taskbar_hint(True)
        self.set_skip_pager_hint(True)
        self.set_resizable(False)
        self.set_default_size(W, H)
        self.fullscreen()
        self.fraction = 0.02
        overlay = Gtk.Overlay()
        self.add(overlay)
        try:
            pix = GdkPixbuf.Pixbuf.new_from_file_at_scale(BG, W, H, False)
            image = Gtk.Image.new_from_pixbuf(pix)
        except Exception:
            image = Gtk.Image()
        overlay.add(image)
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        box.set_valign(Gtk.Align.END)
        box.set_margin_bottom(56)
        box.set_margin_start(190)
        box.set_margin_end(190)
        self.label = Gtk.Label(label='STARTING JONO’S BEATBOX')
        self.label.set_xalign(0.5)
        self.label.get_style_context().add_class('caption')
        box.pack_start(self.label, False, False, 0)
        self.bar = Gtk.ProgressBar()
        self.bar.set_fraction(self.fraction)
        self.bar.set_size_request(1220, 16)
        box.pack_start(self.bar, False, False, 0)
        overlay.add_overlay(box)
        css = Gtk.CssProvider()
        css.load_from_data(b'''
        window { background-color: #070b19; }
        .caption { color: #dff6ff; font: 700 18px Sans; letter-spacing: 4px; }
        progressbar trough { min-height: 14px; border-radius: 8px; background-color: rgba(8,16,32,0.82); border: 1px solid rgba(80,180,220,0.55); }
        progressbar progress { min-height: 14px; border-radius: 8px; background-image: linear-gradient(90deg,#14d7ff,#8b5cf6,#f472d0); }
        ''')
        Gtk.StyleContext.add_provider_for_screen(Gdk.Screen.get_default(), css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION)
        GLib.timeout_add(120, self.tick)
        GLib.timeout_add(500, self.check_ready)
        GLib.timeout_add_seconds(45, self.close)
        self.connect('destroy', Gtk.main_quit)
    def check_ready(self):
        try:
            out = subprocess.check_output(["wmctrl", "-l"], text=True, stderr=subprocess.DEVNULL)
        except Exception:
            out = ""
        if "Jono's BeatBox" in out:
            Gtk.main_quit()
            return False
        return True
    def tick(self):
        if self.fraction < 0.94:
            self.fraction = min(0.94, self.fraction + 0.0035)
            self.bar.set_fraction(self.fraction)
        return True

def stop(*_):
    Gtk.main_quit()
signal.signal(signal.SIGTERM, stop)
signal.signal(signal.SIGINT, stop)
Splash().show_all()
Gtk.main()
