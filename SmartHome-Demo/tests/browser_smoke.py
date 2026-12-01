"""Exercise the standalone demo through a loopback-only HTTP server."""
import argparse
import functools
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietServer(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/portfolio/"):
            self.path = self.path.removeprefix("/portfolio")
        super().do_GET()

    def log_message(self, *_args):
        pass


def run(browser, url):
    desktop = browser.new_context(viewport={"width": 1440, "height": 1000})
    page = desktop.new_page()
    errors, external, failed = [], [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request", lambda req: external.append(req.url) if not req.url.startswith(url) else None)
    page.on("response", lambda res: failed.append((res.status, res.url)) if res.status >= 400 else None)
    page.set_default_timeout(5000)
    page.goto(url)
    header = page.get_by_role("navigation", name="Dashboard pages")
    expect(page.locator(".dashboard-shell")).to_be_visible()
    expect(page.locator("#plan-root image")).to_have_count(4)
    drawer = page.locator(".floorplan-controls")
    button = page.get_by_role
    kitchen = "switch.demo_kitchen_line"
    cover = "cover.demo_garage_door_1_garage_door"

    def read(device):
        return page.evaluate("""async id => (await import('./simulation.js')).simulation.states[id]""", device)

    def floor(key):
        page.locator(f'[data-dashboard-floor="{key}"]').click()
        expect(page.locator(f'[data-floor-layer="{key}"][data-floor-active]')).to_have_count(1)
        expect(page.locator('#plan-root svg.floorplan-swapping')).to_have_count(0)

    button("button", name="Expand navigation").click()
    expect(button("button", name="Collapse navigation")).to_be_visible()
    page.locator("#zone_control_kitchen").click()
    expect(drawer).to_have_class("floorplan-controls is-visible")
    line = drawer.get_by_role("switch", name="Line", exact=True)
    line.click()
    assert read(kitchen)["state"] == "on"
    expect(page.locator("#room_kitchen_light")).to_have_class("room-on")
    assert page.locator("#room_kitchen_light").evaluate(
        "element => getComputedStyle(element).transitionDuration"
    ) not in ("0s", "")
    page.get_by_text("Demo Mode", exact=True).click()
    expect(drawer).to_have_attribute("aria-hidden", "true")
    page.locator("#zone_control_kitchen").focus()
    page.keyboard.press("Enter")
    expect(drawer).to_have_attribute("aria-hidden", "false")
    drawer.get_by_role("button", name="All On", exact=True).click()
    assert read("switch.demo_kitchen_sconce")["state"] == "on"
    drawer.get_by_role("button", name="All Off", exact=True).click()
    assert read(kitchen)["state"] == "off"
    line.click()
    page.keyboard.press("Escape")
    expect(drawer).to_have_attribute("aria-hidden", "true")

    for key in ("floor-1", "basement", "backyard", "ground"):
        floor(key)

    page.locator('[data-garage-opener="garage-door-1"]').click()
    drawer.get_by_role("button", name="Open Garage Door 1").click()
    drawer.get_by_role("button", name="Confirm opening Garage Door 1").click()
    expect(drawer.get_by_role("button", name="Close Garage Door 1")).to_be_enabled()
    assert read(cover)["state"] == "open"
    drawer.get_by_role("button", name="Close Garage Door 1").click()
    expect(drawer.get_by_role("button", name="Open Garage Door 1")).to_be_enabled()
    page.keyboard.press("Escape")

    page.locator("#zone_control_outdoor_entrance").dispatch_event("click")
    unlock = drawer.locator(".entrance-lock button")
    unlock.click()
    if read("lock.demo_outdoor_front_door")["state"] == "locked":
        unlock.click()
    assert read("lock.demo_outdoor_front_door")["state"] == "unlocked"
    unlock.click()
    assert read("lock.demo_outdoor_front_door")["state"] == "locked"
    page.keyboard.press("Escape")

    page.locator("#zone_control_hallway1").click()
    slider = drawer.locator(".light-brightness:visible")
    expect(slider).to_be_visible()
    slider.evaluate("node => {node.value=45; node.dispatchEvent(new Event('change',{bubbles:true}));}")
    assert read("light.demo_hallway_1")["attributes"]["brightness"] == 115
    page.keyboard.press("Escape")

    floor("backyard")
    page.locator("#zone_control_backyard").click()
    drawer.get_by_role("switch", name="Backyard Fan").click()
    assert read("switch.demo_backyard_fan")["state"] == "on"
    page.keyboard.press("Escape")

    floor("floor-1")
    page.locator("#zone_control_floor1_laundry").click()
    washer = drawer.locator('[data-appliance="washer"]')
    washer.locator("select").first.select_option("Start")
    assert read("sensor.demo_laundry_room_washer_machine_state")["state"] == "running"
    washer.locator("select").first.select_option("Pause")
    assert read("sensor.demo_laundry_room_washer_machine_state")["state"] == "paused"
    washer.locator("select").nth(1).select_option("Heavy")
    assert read("select.demo_laundry_room_washer_soil_level")["state"] == "Heavy"
    washer.locator("select").nth(2).select_option("High")
    washer.locator("select").nth(3).select_option("Hot")
    assert read("select.demo_laundry_room_washer_spin_level")["state"] == "High"
    assert read("select.demo_laundry_room_washer_water_temperature")["state"] == "Hot"
    washer.get_by_label("Rinse cycles").fill("3")
    washer.get_by_role("button", name="Set", exact=True).click()
    assert read("number.demo_laundry_room_washer_rinse_cycles")["state"] == "3"
    dryer = drawer.locator('[data-appliance="dryer"]')
    dryer.locator('select').first.select_option('Start')
    assert read("sensor.demo_laundry_room_dryer_machine_state")["state"] == "running"
    dryer.get_by_role("switch", name="Wrinkle prevent").click()
    assert read("switch.demo_laundry_room_dryer_wrinkle_prevent")["state"] == "on"
    page.keyboard.press("Escape")

    button("button", name="Climate", exact=True).click()
    thermostats = drawer.locator(".thermostat-ui:visible")
    expect(thermostats).to_have_count(4)
    for index in range(4):
        panel = thermostats.nth(index)
        before = panel.locator("output").inner_text()
        panel.get_by_role("button", name="Raise target temperature").click()
        expect(panel.locator("output")).not_to_have_text(before)
        panel.get_by_role("combobox", name="Thermostat mode").select_option("cool")
    page.keyboard.press("Escape")

    page.locator(".dashboard-weather").click()
    tabs = drawer.get_by_role("tab")
    expect(tabs).to_have_count(3)
    for index in range(3):
        tabs.nth(index).click()
        expect(tabs.nth(index)).to_have_attribute("aria-selected", "true")
        expect(drawer.locator(".weather-content")).not_to_contain_text("Unavailable")
        if index:
            expect(drawer.locator(".weather-forecast-row").first).to_be_visible()
    page.keyboard.press("Escape")

    button("button", name="Cameras", exact=True).click()
    camera_controls = drawer.locator(".control-row").get_by_role("button", name="Details")
    expect(camera_controls).to_have_count(3)
    for index in range(3):
        if drawer.get_attribute("aria-hidden") == "true":
            button("button", name="Cameras", exact=True).click()
        camera_controls.nth(index).click()
        expect(page.get_by_text("SIMULATED CAMERA", exact=True)).to_be_visible()
        button("button", name="Day / night", exact=True).click()
        button("button", name="Simulate motion", exact=True).click()
        expect(page.get_by_text("Fictional motion event detected.", exact=True)).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator("#details")).not_to_be_visible()
    for camera in ("front_entry","backyard","garage"):
        fixture=read("camera.demo_"+camera)
        assert fixture["state"]=="motion" and fixture["attributes"]["night"] is False
    page.keyboard.press("Escape")

    button("button", name="Mini Player", exact=True).click()
    drawer.get_by_role("button", name="Play", exact=True).click()
    page.keyboard.press("Escape")
    header.get_by_role("link", name="Controller").click()
    page.get_by_role("link", name="Media", exact=True).click()
    expect(button("button", name="Pause", exact=True)).to_be_visible()
    button("button", name="Next", exact=True).click()
    expect(page.get_by_text("Quiet Morning", exact=True)).to_be_visible()
    button("button", name="Mute", exact=True).click()
    expect(button("button", name="Unmute", exact=True)).to_be_visible()
    button("button", name="Previous", exact=True).click()
    button("button", name="Stop", exact=True).click()
    page.get_by_role("link", name="Floorplan", exact=True).click()
    pins = page.locator(".controller-plan .pin")
    expect(pins).to_have_count(9)
    for i in range(9):
        pin=pins.nth(i)
        before=pin.get_attribute("aria-pressed")
        pin.dispatch_event("click")
        expect(pin).to_have_attribute("aria-pressed","false" if before=="true" else "true")
        pin.dispatch_event("click")
        expect(pin).to_have_attribute("aria-pressed",before)

    header.get_by_role("link", name="Living House").click()
    expect(page.locator(".house-frame img")).to_be_visible()
    assert read(kitchen)["state"] == "on"
    page.locator(".house-controls").get_by_role("button", name="Kitchen Line On").click()
    assert read(kitchen)["state"] == "off"
    header.get_by_role("link", name="2D", exact=True).click()
    floor("ground")
    page.locator("#zone_control_kitchen").click()
    expect(line).to_have_attribute("aria-checked", "false")
    line.click()
    page.reload()
    expect(page.locator(".dashboard-shell")).to_be_visible()
    assert read(kitchen)["state"] == "on"

    clone=page.context.new_page()
    clone.goto(url + "#living-house-test")
    expect(clone.locator(".house-controls").get_by_role("button", name="Kitchen Line On")).to_be_visible()
    clone.locator(".house-controls").get_by_role("button", name="Kitchen Line On").click()
    page.locator('#zone_control_kitchen').click()
    expect(line).to_have_attribute('aria-checked','false')
    clone.close()

    header.get_by_role("link", name="3D Smart Home").click()
    combo=page.get_by_role("combobox",name="3D floor")
    counts=[]
    for index in range(3):
        combo.select_option(str(index))
        rooms=page.locator(".room-list button")
        counts.append(rooms.count())
        for room in rooms.all():
            room.click()
            expect(room).to_have_attribute("aria-pressed", "true")
    assert sum(counts)==33
    for label in ("Rotate left", "Rotate right", "Zoom in", "Zoom out", "Top view", "Reset view"):
        button("button", name=label, exact=True).click()
    assert page.locator(".model-stage canvas").evaluate(
        "canvas => canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some(value=>value>0)"
    )

    header.get_by_role("link",name="Map",exact=True).click()
    map_view=page.locator("#view-map")
    expect(map_view).to_be_visible()
    for label in ("Zoom in","Zoom out","Reset map","Demo home"):
        map_view.get_by_role("button", name=label, exact=True).click()
    expect(page.locator("#details")).to_be_visible()
    page.keyboard.press("Escape")
    map_view.get_by_role("button",name="Fictional garden camera").click()
    expect(page.get_by_text("Fictional motion event detected.",exact=True)).to_be_visible()
    page.keyboard.press("Escape")
    header.get_by_role("link",name="2D",exact=True).click()
    button("button", name="Scenes", exact=True).click()
    drawer.get_by_role("button",name="Details for All Off",exact=True).click()
    button("button", name="Activate scene", exact=True).click()
    assert read("switch.demo_kitchen_main")["state"] == "off"
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")
    button("button", name="Notifications", exact=True).click()
    expect(page.get_by_text("Recent local simulation activity.")).to_be_visible()
    page.keyboard.press("Escape")
    button("button",name="Reset Simulation",exact=True).click()
    expect(page.locator("#notice")).to_have_text("Simulation reset.")
    assert read("switch.demo_kitchen_main")["state"] == "on"
    assert read(kitchen)["state"] == "off"

    page.emulate_media(reduced_motion="reduce")
    census=page.evaluate("""() => {
      const svg=document.querySelector('.dashboard-map > svg');
      const results={zones:0, toggles:0, rooms:[]};
      for (const floor of svg.querySelectorAll('[data-floor-layer]')) {
        svg.switchFloor(floor.getAttribute('data-floor-layer'));
        for (const zone of floor.querySelectorAll('[id^=zone_control_]')) {
          zone.dispatchEvent(new MouseEvent('click',{bubbles:true}));
          const panel=document.querySelector('.floorplan-controls.is-visible');
          if (!panel) throw new Error('Room did not open: '+zone.id);
          results.zones++;
          results.rooms.push(zone.id);
          for (const toggle of panel.querySelectorAll('.light-toggle')) {
            if (!(toggle.offsetWidth && !toggle.disabled)) continue;
            const before=toggle.getAttribute('aria-checked');
            toggle.click();
            if (toggle.getAttribute('aria-checked')===before) throw new Error('Toggle did not work in '+zone.id);
            results.toggles++;
          }
          svg.closeRoomControls(false);
        }
      }
      return results;
    }""")
    assert census["zones"] >= 28 and census["toggles"] >= 45, census
    assert not errors and not external and not failed, (errors,external,failed)
    print(f'Desktop: 5 pages, 4 floor layers, {census["zones"]} zone controls, {census["toggles"]} room toggles, 9 controller pins and 33 model rooms.')
    print("Weather tabs, camera controls, thermostats, locks, garage movement, laundry, fan, media, scenes, notification log, reset and cross-page/tab state passed.")
    print("No external requests, broken assets or unhandled page errors.")
    desktop.close()


def responsive(browser,url,devices):
    for label, settings in devices:
        context=browser.new_context(**settings)
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda exc:errors.append(str(exc)))
        page.goto(url)
        expect(page.locator(".dashboard-shell")).to_be_visible()
        page.locator("#zone_control_kitchen").tap()
        expect(page.locator(".floorplan-controls")).to_have_attribute("aria-hidden","false")
        page.get_by_role("button",name="Close controls",exact=True).click()
        expect(page.locator(".floorplan-controls")).to_have_attribute("aria-hidden","true")
        page.locator(".dashboard-map > svg").evaluate("""node => {
          const props={bubbles:true,pointerType:'touch',isPrimary:true,pointerId:7,clientY:140};
          node.dispatchEvent(new PointerEvent('pointerdown',{...props,clientX:220}));
          node.dispatchEvent(new PointerEvent('pointerup',{...props,clientX:100}));
        }""")
        expect(page.locator('[data-floor-layer="basement"][data-floor-active]')).to_have_count(1)
        for link in page.locator("[data-view]").all():
            link.click()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), label
        assert not errors, (label,errors)
        print(f"{label}: floorplan controls and all five layouts passed without horizontal overflow.")
        context.close()


def main():
    cli=argparse.ArgumentParser()
    default_chrome=Path(os.getenv("ProgramFiles","C:/Program Files"))/"Google/Chrome/Application/chrome.exe"
    cli.add_argument("--chrome",type=Path,default=default_chrome if default_chrome.exists() else None)
    args=cli.parse_args()
    handler=functools.partial(QuietServer,directory=ROOT)
    server=ThreadingHTTPServer(("127.0.0.1",0),handler)
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            kwargs={"executable_path":str(args.chrome)} if args.chrome else {}
            browser=pw.chromium.launch(**kwargs)
            address=f"http://127.0.0.1:{server.server_port}/portfolio/"
            run(browser,address)
            devices=[("iPad portrait emulation",dict(pw.devices["iPad Mini"])),
                     ("iPad landscape emulation",dict(pw.devices["iPad Mini landscape"])),
                     ("Mobile phone emulation",dict(pw.devices["iPhone 13"]))]
            for _,settings in devices:
                settings.pop("default_browser_type",None)
            responsive(browser,address,devices)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__=="__main__":
    main()
