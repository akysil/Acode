// @vitest-environment happy-dom

import startDrag from "handlers/editorFileTab";
import openTabContextMenu from "handlers/tabContextMenu";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("handlers/tabContextMenu", () => ({ default: vi.fn() }));
vi.mock("lib/settings", () => ({ default: { value: {} } }));
vi.mock("lib/config", () => ({ default: {} }));
vi.mock("motion", () => ({ animate: () => Promise.resolve() }));

afterEach(() => {
	document.body.replaceChildren();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

it.each([
	["pause", false],
	["pause", true],
	["touchcancel", false],
	["touchcancel", true],
])("cancels a tab drag on %s (moved: %s)", (event, moved) => {
	const { list, first, tab, file } = setupTabs();
	startDrag({ target: tab });
	if (moved) {
		document.dispatchEvent(new MouseEvent("mousemove", { clientX: -20 }));
		expect(list.firstChild).toBe(tab);
	}
	document.dispatchEvent(new Event(event));
	expect(list.firstChild).toBe(first);
	expect(document.querySelector(".drag")).toBeNull();
	expect(tab.style.opacity).toBe("");
	expect(openTabContextMenu).not.toHaveBeenCalled();
	startDrag({ target: tab });
	document.dispatchEvent(new Event("touchend"));
	expect(openTabContextMenu).toHaveBeenCalledExactlyOnceWith(file);
});

it("releases a long press when the dismissed menu mask no longer bubbles touchend", () => {
	const { tab, file } = setupTabs();
	startDrag({ target: tab });
	document.dispatchEvent(
		new PointerEvent("pointerup", { pointerType: "touch" }),
	);
	expect(document.querySelector(".drag")).toBeNull();
	document.dispatchEvent(new Event("touchend"));
	expect(openTabContextMenu).toHaveBeenCalledExactlyOnceWith(file);
});

function setupTabs() {
	const list = document.createElement("ul");
	list.className = "open-file-list";
	const first = document.createElement("li");
	const tab = document.createElement("li");
	first.className = "tile";
	tab.className = "tile";
	list.append(first, tab);
	document.body.append(list);
	const file = { tab };
	vi.stubGlobal("app", document.body);
	vi.stubGlobal("editorManager", {
		files: [{ tab: first }, file],
		activeFile: file,
	});
	vi.spyOn(document, "elementFromPoint").mockReturnValue(first);
	return { list, first, tab, file };
}
