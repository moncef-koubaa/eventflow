"""Build two local Mule Kernel deployments from pinned public artifacts on Linux."""

import hashlib
import json
import shutil
import subprocess
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parent
runtime = root.parent / ".mule"
t = runtime / "cache"
t.mkdir(parents=True, exist_ok=True)
base = "https://repository.mulesoft.org/nexus/content/repositories/public/org/mule/"
artifacts = {
    "distributions/mule-standalone/4.9.0/mule-standalone-4.9.0.zip": "69f3e997f4305a1e3c1c7c966a48494f64f19fd3d75ea5772e5c4d32c44edf03",
    "connectors/mule-http-connector/1.10.3/mule-http-connector-1.10.3-mule-plugin.jar": "5fb305b97f12218bbf54881d0b95b7d29b35fc3df0bf4468a7d0102937cbf9b2",
    "connectors/mule-sockets-connector/1.2.5/mule-sockets-connector-1.2.5-mule-plugin.jar": "4f40e2348e066740f0183c018dde2418184771a076ec31441a4c46eb7d3cb2cc",
    "modules/mule-module-cors-kernel/1.1.2/mule-module-cors-kernel-1.1.2.jar": "407e3ca28021600aa3d710e1e0fd37911bf69ea65a66930c991f457259ce7089",
    "sdk/mule-sdk-api/0.7.0/mule-sdk-api-0.7.0.jar": "ddc4cb01be087144f713b0d6ebcad1746d135c86f0cdcf590f84ee338acd6d99",
    "sdk/mule-sdk-compatibility-api/0.7.4/mule-sdk-compatibility-api-0.7.4.jar": "f9152eb930a8d50cd51828668928b7d5bf1c65169a34176f95a17bd8ccf450b9",
}


def download():
    for path, digest in artifacts.items():
        file = t / Path(path).name
        if not file.exists():
            subprocess.run(
                ["curl", "-fSL", "--retry", "2", base + path, "-o", str(file)],
                check=True,
            )
        sha = hashlib.sha256()
        with file.open("rb") as data:
            for block in iter(lambda: data.read(1024 * 1024), b""):
                sha.update(block)
        if sha.hexdigest() != digest:
            raise SystemExit(
                f"Checksum mismatch. Check the download and remove {file} before retrying."
            )


def package(app):
    # Create the Mule classloader descriptors directly for this fixed set of connectors.
    name = app + "-esb"
    src = root / name
    home = runtime / app
    z = zipfile.ZipFile(t / (name + ".jar"), "w")

    def write(path, data):
        z.writestr(path, json.dumps(data))

    def coord(group, art, ver, cl=None):
        c = dict(groupId=group, artifactId=art, version=ver, type="jar")
        if cl:
            c["classifier"] = cl
        return c

    def dep(file, group, art, ver, cl=None, children=None):
        c = coord(group, art, ver, cl)
        key = "repository/" + group.replace(".", "/") + "/" + art + "/" + ver + "/"
        uri = key + art + "-" + ver + ("-" + cl if cl else "") + ".jar"
        z.write(file, uri)
        if children is not None:
            write(
                key + "classloader-model.json",
                dict(version="1.2.0", artifactCoordinates=c, dependencies=children),
            )
        return dict(artifactCoordinates=c, uri=uri)

    libs = []
    for group, art, ver in [
        ("org.mule.sdk", "mule-sdk-api", "0.7.0"),
        ("org.mule.sdk", "mule-sdk-compatibility-api", "0.7.4"),
        ("org.mule.modules", "mule-module-cors-kernel", "1.1.2"),
        ("org.apache.commons", "commons-lang3", "3.17.0"),
        ("commons-io", "commons-io", "2.18.0"),
        ("com.sun.activation", "jakarta.activation", "1.2.2"),
    ]:
        f = art + "-" + ver + ".jar"
        libs.append(
            dep(t / f if (t / f).exists() else home / "lib/opt" / f, group, art, ver)
        )
    s = dep(
        t / "mule-sockets-connector-1.2.5-mule-plugin.jar",
        "org.mule.connectors",
        "mule-sockets-connector",
        "1.2.5",
        "mule-plugin",
        [libs[0], libs[3], libs[4]],
    )
    h = dep(
        t / "mule-http-connector-1.10.3-mule-plugin.jar",
        "org.mule.connectors",
        "mule-http-connector",
        "1.10.3",
        "mule-plugin",
        [s] + libs,
    )
    write(
        "META-INF/mule-artifact/classloader-model.json",
        dict(
            version="1.2.0",
            artifactCoordinates=coord(
                "tn.insat.eventflow", name, "1.0.0", "mule-application"
            ),
            dependencies=[s, h],
        ),
    )
    ldr = dict(id="mule", attributes={})
    write(
        "META-INF/mule-artifact/mule-artifact.json",
        dict(
            name=name,
            minMuleVersion="4.9.0",
            requiredProduct="MULE",
            classLoaderModelLoaderDescriptor=ldr,
            bundleDescriptorLoader=ldr,
            configs=[app + ".xml"],
        ),
    )
    z.write(src / "src/main/mule" / (app + ".xml"), app + ".xml")
    z.close()
    shutil.copy(t / (name + ".jar"), home / "apps" / (name + ".jar"))


if __name__ == "__main__":
    download()
    for app in ["sales", "finance"]:
        home = runtime / app
        if not home.exists():
            subprocess.run(
                [
                    "unzip",
                    "-qo",
                    str(t / "mule-standalone-4.9.0.zip"),
                    "-d",
                    str(runtime),
                ],
                check=True,
            )
            (runtime / "mule-standalone-4.9.0").rename(home)
            conf = home / "conf/wrapper.conf"
            conf.write_text(
                conf.read_text()
                .replace("wrapper.java.initmemory=1024", "wrapper.java.initmemory=160")
                .replace("wrapper.java.maxmemory=1024", "wrapper.java.maxmemory=512")
            )
        package(app)
        print("Prepared", home)
