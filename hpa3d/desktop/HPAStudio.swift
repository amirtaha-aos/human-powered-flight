import Cocoa
import WebKit

final class Studio: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKDownloadDelegate {
    var window: NSWindow!
    var web: WKWebView!
    var server: Process?
    var baseURL: URL?
    var pendingOutput = ""
    var started = false
    var closing = false
    var output: Pipe?

    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        let appItem = NSMenuItem(); menu.addItem(appItem)
        let appMenu = NSMenu(); appItem.submenu = appMenu
        appMenu.addItem(withTitle: "About Human-Powered Aircraft Design", action: #selector(about), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Quit", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let editItem = NSMenuItem(); menu.addItem(editItem); let edit = NSMenu(title: "Edit"); editItem.submenu = edit
        for (name,action,key) in [("Copy","copy:","c"),("Paste","paste:","v"),("Select All","selectAll:","a")] { edit.addItem(withTitle:name,action:Selector(action),keyEquivalent:key) }
        let viewItem = NSMenuItem(); menu.addItem(viewItem); let view = NSMenu(title:"View"); viewItem.submenu=view
        view.addItem(withTitle:"Reload",action:#selector(reload),keyEquivalent:"r")
        view.addItem(withTitle:"Dashboard",action:#selector(dashboard),keyEquivalent:"1")
        view.addItem(withTitle:"Engineering Review",action:#selector(review),keyEquivalent:"2")
        NSApp.mainMenu=menu
        window=NSWindow(contentRect:NSRect(x:0,y:0,width:1320,height:860),styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.title="Human-Powered Aircraft Design";window.minSize=NSSize(width:850,height:650);window.center()
        let conf=WKWebViewConfiguration();conf.preferences.javaScriptCanOpenWindowsAutomatically=false
        web=WKWebView(frame:window.contentView!.bounds,configuration:conf);web.autoresizingMask=[.width,.height];web.navigationDelegate=self
        window.contentView=web
        web.loadHTMLString("<html dir='rtl'><body style='background:#151e27;color:#e7c68c;font:24px system-ui;padding:80px'>در حال راه‌اندازی طراحی هواپیمای انسان‌نیرو…<p style='font-size:16px'>Human-Powered Aircraft Design · H.1</p></body></html>",baseURL:nil)
        window.makeKeyAndOrderFront(nil);NSApp.activate(ignoringOtherApps:true)
        launchServer()
    }
    func launchServer() {
        guard let resources=Bundle.main.resourceURL else {fail("Missing application resources");return}
        let python=resources.appendingPathComponent("python/bin/python3.12")
        let project=resources.appendingPathComponent("hpa3d")
        let process=Process();process.executableURL=python;process.arguments=["-I",project.appendingPathComponent("app.py").path,"--port","0","--no-browser"]
        // -I excludes the script directory; use -E/-s instead for the bundled local imports.
        process.arguments=["-E","-s",project.appendingPathComponent("app.py").path,"--port","0","--no-browser"]
        process.currentDirectoryURL=project
        var env=ProcessInfo.processInfo.environment;env.removeValue(forKey:"PYTHONHOME");env.removeValue(forKey:"PYTHONPATH");env["PYTHONDONTWRITEBYTECODE"]="1";process.environment=env
        let pipe=Pipe();output=pipe;process.standardOutput=pipe;process.standardError=pipe
        pipe.fileHandleForReading.readabilityHandler={ [weak self] handle in
            let data=handle.availableData
            guard !data.isEmpty, let text=String(data:data,encoding:.utf8) else {return}
            DispatchQueue.main.async { self?.receive(text) }
        }
        process.terminationHandler={ [weak self] p in DispatchQueue.main.async {
            guard let self=self,!self.closing else{return}; self.fail("The local model server stopped (\(p.terminationStatus)). Please reopen the app.")
        }}
        server=process
        do {try process.run()} catch {fail(error.localizedDescription)}
        DispatchQueue.main.asyncAfter(deadline:.now()+15) {[weak self] in
            if let self=self,!self.started,!self.closing {self.fail("The bundled model did not start.\n"+self.pendingOutput.suffix(1200))}
        }
    }
    func receive(_ text:String){
        pendingOutput+=text;if pendingOutput.count>6000{pendingOutput=String(pendingOutput.suffix(6000))}
        guard !started else{return}
        for line in pendingOutput.components(separatedBy:.newlines) {
            if line.hasPrefix("http://127.0.0.1:"),let url=URL(string:line.trimmingCharacters(in:.whitespacesAndNewlines)),url.port != nil {
                started=true;baseURL=url;dashboard();break
            }
        }
    }
    @objc func dashboard(){if let url=baseURL{web.load(URLRequest(url:URL(string:"/?layout=tractor",relativeTo:url)!))}}
    @objc func review(){if let url=baseURL{web.load(URLRequest(url:url.appendingPathComponent("engineering-review.html")))}}
    @objc func reload(){web.reload()}
    @objc func about(){let a=NSAlert();a.messageText="Human-Powered Aircraft Design · H.1";a.informativeText="Local 3D design studio and engineering review. Bundled Python runtime; no external server required. Concept model, not flight approval.";a.runModal()}
    func fail(_ message:String){let a=NSAlert();a.messageText="HPA Studio";a.informativeText=message;a.runModal()}
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{return true}
    func applicationWillTerminate(_ notification:Notification){closing=true;output?.fileHandleForReading.readabilityHandler=nil;if server?.isRunning==true{server?.terminate()}}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        if action.shouldPerformDownload{decisionHandler(.download);return}
        if let url=action.request.url,let host=url.host,host != "127.0.0.1" {NSWorkspace.shared.open(url);decisionHandler(.cancel);return}
        decisionHandler(.allow)
    }
    func webView(_ webView:WKWebView,navigationAction:WKNavigationAction,didBecome download:WKDownload){download.delegate=self}
    func webView(_ webView:WKWebView,navigationResponse:WKNavigationResponse,didBecome download:WKDownload){download.delegate=self}
    func download(_ download:WKDownload,decideDestinationUsing response:URLResponse,suggestedFilename:String,completionHandler:@escaping(URL?)->Void){
        let panel=NSSavePanel();panel.nameFieldStringValue=suggestedFilename;panel.canCreateDirectories=true
        panel.beginSheetModal(for:window){result in completionHandler(result == .OK ? panel.url:nil)}
    }
    func download(_ download:WKDownload,didFailWithError error:Error,resumeData:Data?){fail("Download failed: "+error.localizedDescription)}
}
let app=NSApplication.shared
let delegate=Studio()
app.delegate=delegate
app.setActivationPolicy(.regular)
app.run()
