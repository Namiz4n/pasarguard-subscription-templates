#!/usr/bin/env python3
"""Render every built template with real Jinja2, panel-style context.

PasarGuard renders subscription templates server-side with
Environment(autoescape=True) + custom filters {yaml, except, only,
datetime, bytesformat}. A template error (e.g. unknown filter) makes
the whole subscription link return HTTP 500, so every template must
render cleanly with panel-like data: pydantic-style user object with
enum status/strategy, datetimes, group_names, next_plan object/None,
apps with enum platform, and missing optional fields.

Run: python3 tests/jinja-render.py   (requires jinja2)
"""
import datetime
import enum
import json
import pathlib
import re
import sys
import types

from jinja2 import Environment, FileSystemLoader

ROOT = pathlib.Path(__file__).resolve().parent.parent
SLUGS = ["bento", "aurora", "midnight", "liquid", "neon",
         "royal", "minimal", "rgb", "nature", "orbit"]


class Status(str, enum.Enum):
    active = "active"
    on_hold = "on_hold"


class Strategy(str, enum.Enum):
    month = "month"


class Platform(str, enum.Enum):
    android = "android"


def make_user(**over):
    user = types.SimpleNamespace(
        username="EBi", status=Status.active, used_traffic=16_000_000_000,
        lifetime_used_traffic=20_000_000_000, data_limit=None,
        expire=datetime.datetime(2027, 1, 1, tzinfo=datetime.timezone.utc),
        subscription_url="https://sub.example/sub/token",
        online_at=datetime.datetime.now(datetime.timezone.utc),
        note="یادداشت کاربر </script><b>x</b>",
        group_names=["Main", "User"], group_ids=[1, 2],
        admin=types.SimpleNamespace(username="Namizan",
                                    support_url="https://t.me/",
                                    profile_title=None),
        created_at=datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc),
        edit_at=None, data_limit_reset_strategy=Strategy.month,
        hwid_limit=1,
        next_plan=types.SimpleNamespace(data_limit=1000, expire=30,
                                        add_remaining_traffic=True),
        on_hold_timeout=None, auto_delete_in_days=None,
        ip="203.0.113.45", last_client="v2rayNG/1.10.11",
        # deliberately absent: groups, group, support_url, next_reset,
        # device_limit, ip_limit, registered_devices, status_emoji,
        # update_interval, sub_updated_at
    )
    for k, v in over.items():
        setattr(user, k, v)
    return user


def make_app():
    return types.SimpleNamespace(
        name="v2rayNG", platform=Platform.android,
        description={"fa": "توضیح", "en": "desc"},
        import_url="v2rayng://install-sub?url=x", download_url="https://example.com",
        download_links=[types.SimpleNamespace(
            name="dl", url="https://example.com", language="en")],
        icon_url="", tutorial_url="", tutorial_markdown="",
        preferred_format="links", recommended=True)


CONTEXTS = {
    "full": dict(user=make_user(),
                 links=["vless://abc#Germany", "trojan://def#France"],
                 announce="اطلاعیه", announce_url="https://example.com",
                 apps=[make_app()]),
    "minimal": dict(user=make_user(note=None, group_names=None, admin=None,
                                   next_plan=None, expire=None, online_at=None,
                                   data_limit=50_000_000_000,
                                   data_limit_reset_strategy=None,
                                   hwid_limit=None, status=Status.on_hold),
                    links=[], announce="", announce_url="", apps=[]),
    "no-user": {},
}


def embedded_json(html):
    m = re.search(r'id="pg-embedded-data"><!--(.*?)--></script>', html, re.S)
    assert m, "embedded data block missing"
    body = m.group(1).strip()
    # strip the Jinja comment guards around the JSON payload
    body = body.removeprefix("-->").removesuffix("<!--").strip()
    return json.loads(body) if body else None


def main():
    env = Environment(loader=FileSystemLoader(str(ROOT / "templates")),
                      autoescape=True)
    # panel custom filters (names only; templates must not need others)
    env.filters.update({name: (lambda v, *a: v) for name in
                        ["yaml", "except", "only", "datetime", "bytesformat"]})
    failures = 0
    for slug in SLUGS:
        for name, ctx in CONTEXTS.items():
            try:
                html = env.get_template(f"{slug}/index.html").render(ctx)
                data = embedded_json(html)
                if name == "full":
                    assert data["user"]["username"] == "EBi"
                    assert data["user"]["note"] == "یادداشت کاربر </script><b>x</b>", data["user"]["note"]
                    assert data["user"]["status"] == "active", data["user"]["status"]
                    assert "ip" not in data["user"] and "last_ip" not in data["user"]
                    assert "last_client" not in data["user"] and "user_agent" not in data["user"]
                    assert data["user"]["hwid_limit"] == 1
                    assert "groups" not in data["user"]
                    assert data["user"]["next_plan"]["add_remaining_traffic"] is True
                    assert data["apps"][0]["platform"] == "android"
                    assert data["apps"][0]["recommended"] is True
                if name == "minimal":
                    assert data["user"]["note"] == ""
                    assert data["user"]["hwid_limit"] is None
                    assert "ip" not in data["user"]
                if name == "no-user":
                    assert data is None
                print(f"PASS {slug} [{name}]")
            except Exception as exc:  # noqa: BLE001
                failures += 1
                print(f"FAIL {slug} [{name}]: {type(exc).__name__}: {exc}")
    if failures:
        print(f"{failures} FAILURE(S)")
        return 1
    print("ALL JINJA RENDER TESTS PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
