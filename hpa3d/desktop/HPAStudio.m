#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
@interface Studio : NSObject <NSApplicationDelegate, WKNavigationDelegate, WKDownloadDelegate>
@property NSWindow *window;
@property WKWebView *web;
@property NSTask *server;
@property NSPipe *pipe;
@property NSURL *baseURL;
@property NSMutableString *output;
@property BOOL closing;
@end
@implementation Studio
- (void)applicationDidFinishLaunching:(NSNotification *)notification {
 NSMenu *menu=[NSMenu new]; NSMenuItem *item=[NSMenuItem new];[menu addItem:item];NSMenu *appMenu=[NSMenu new];item.submenu=appMenu;
 [appMenu addItemWithTitle:@"About Human-Powered Aircraft Design" action:@selector(about:) keyEquivalent:@""];
 [appMenu addItem:NSMenuItem.separatorItem];[appMenu addItemWithTitle:@"Quit" action:@selector(terminate:) keyEquivalent:@"q"];
 NSMenuItem *editItem=[NSMenuItem new];[menu addItem:editItem];NSMenu *edit=[[NSMenu alloc]initWithTitle:@"Edit"];editItem.submenu=edit;
 [edit addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];[edit addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];[edit addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];
 NSMenuItem *viewItem=[NSMenuItem new];[menu addItem:viewItem];NSMenu *view=[[NSMenu alloc]initWithTitle:@"View"];viewItem.submenu=view;
 [view addItemWithTitle:@"Reload" action:@selector(reload:) keyEquivalent:@"r"];[view addItemWithTitle:@"Dashboard" action:@selector(dashboard:) keyEquivalent:@"1"];[view addItemWithTitle:@"3D Flow Analysis" action:@selector(aerodynamics:) keyEquivalent:@"3"];NSApp.mainMenu=menu;
 self.window=[[NSWindow alloc]initWithContentRect:NSMakeRect(0,0,1320,860) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable|NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
 self.window.title=@"Human-Powered Aircraft Design";self.window.minSize=NSMakeSize(850,650);[self.window center];
 self.web=[[WKWebView alloc]initWithFrame:self.window.contentView.bounds configuration:[WKWebViewConfiguration new]];self.web.autoresizingMask=NSViewWidthSizable|NSViewHeightSizable;self.web.navigationDelegate=self;self.window.contentView=self.web;
 [self.web loadHTMLString:@"<html dir='rtl'><body style='background:#151e27;color:#e7c68c;font:24px system-ui;padding:80px'>در حال راه‌اندازی طراحی هواپیمای انسان‌نیرو…<p style='font-size:16px'>Human-Powered Aircraft Design · L2</p></body></html>" baseURL:nil];
 [self.window makeKeyAndOrderFront:nil];[NSApp activateIgnoringOtherApps:YES];[self start];
}
- (void)start {
 NSURL *resources=NSBundle.mainBundle.resourceURL;NSURL *project=[resources URLByAppendingPathComponent:@"hpa3d"];
 self.server=[NSTask new];self.server.executableURL=[resources URLByAppendingPathComponent:@"python/bin/python3.12"];
 self.server.arguments=@[@"-B",@"-E",@"-s",[[project URLByAppendingPathComponent:@"app.py"] path],@"--port",@"0",@"--no-browser"];self.server.currentDirectoryURL=project;
 NSMutableDictionary *env=[NSProcessInfo.processInfo.environment mutableCopy];[env removeObjectForKey:@"PYTHONHOME"];[env removeObjectForKey:@"PYTHONPATH"];env[@"PYTHONDONTWRITEBYTECODE"]=@"1";self.server.environment=env;
 self.pipe=[NSPipe pipe];self.server.standardOutput=self.pipe;self.server.standardError=self.pipe;self.output=[NSMutableString new];__weak Studio *weakSelf=self;
 self.pipe.fileHandleForReading.readabilityHandler=^(NSFileHandle *handle){NSData *data=handle.availableData;if(!data.length)return;NSString *s=[[NSString alloc]initWithData:data encoding:NSUTF8StringEncoding];if(s)dispatch_async(dispatch_get_main_queue(),^{[weakSelf receive:s];});};
 self.server.terminationHandler=^(NSTask *task){dispatch_async(dispatch_get_main_queue(),^{Studio *s=weakSelf;if(s&&!s.closing)[s fail:@"The local model server stopped. Please reopen the app."];});};
 NSError *error=nil;if(![self.server launchAndReturnError:&error])[self fail:error.localizedDescription];
 dispatch_after(dispatch_time(DISPATCH_TIME_NOW,15*NSEC_PER_SEC),dispatch_get_main_queue(),^{Studio *s=weakSelf;if(s&&!s.baseURL&&!s.closing)[s fail:[@"The local server did not start.\n" stringByAppendingString:s.output]];});
}
- (void)receive:(NSString *)s {
 [self.output appendString:s];if(self.output.length>6000)[self.output deleteCharactersInRange:NSMakeRange(0,self.output.length-6000)];if(self.baseURL)return;
 for(NSString *line in [self.output componentsSeparatedByCharactersInSet:NSCharacterSet.newlineCharacterSet])if([line hasPrefix:@"http://127.0.0.1:"]){NSURL *url=[NSURL URLWithString:line];if(url.port){self.baseURL=url;[self dashboard:nil];break;}}
}
- (void)dashboard:(id)sender {if(self.baseURL){[NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"/?layout=tractor" relativeToURL:self.baseURL]];[self showLauncher];}}
- (void)showLauncher {
 NSView *view=[[NSView alloc]initWithFrame:NSMakeRect(0,0,600,280)];self.window.contentView=view;[self.window setContentSize:NSMakeSize(600,280)];self.window.minSize=NSMakeSize(600,280);
 NSTextField *title=[NSTextField labelWithString:@"Human-Powered Aircraft Design"];title.font=[NSFont boldSystemFontOfSize:23];title.frame=NSMakeRect(35,210,540,35);[view addSubview:title];
 NSTextField *text=[NSTextField wrappingLabelWithString:@"برنامه در مرورگر باز شد. این پنجره سرور محلی را روشن نگه می‌دارد. با خروج از برنامه، سرور بسته می‌شود.\n\nLocal model server is running. Quit this app to stop it."];text.frame=NSMakeRect(35,100,530,100);text.alignment=NSTextAlignmentRight;[view addSubview:text];
 NSButton *dash=[NSButton buttonWithTitle:@"بازکردن داشبورد" target:self action:@selector(dashboard:)];dash.frame=NSMakeRect(325,40,230,42);[view addSubview:dash];
 NSButton *flow=[NSButton buttonWithTitle:@"تحلیل جریان سه‌بعدی" target:self action:@selector(aerodynamics:)];flow.frame=NSMakeRect(45,40,230,42);[view addSubview:flow];
}
- (void)aerodynamics:(id)sender {if(self.baseURL)[NSWorkspace.sharedWorkspace openURL:[self.baseURL URLByAppendingPathComponent:@"aerodynamics.html"]];}
- (void)reload:(id)sender {[self.web reload];}
- (void)about:(id)sender {[self fail:@"Human-Powered Aircraft Design · L2\nLocal studio with bundled Python. No external server required. Concept model, not flight approval."];}
- (void)fail:(NSString *)message {NSAlert *a=[NSAlert new];a.messageText=@"HPA Studio";a.informativeText=message?:@"Unknown error";[a runModal];}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {return YES;}
- (void)applicationWillTerminate:(NSNotification *)notification {self.closing=YES;self.pipe.fileHandleForReading.readabilityHandler=nil;if(self.server.running)[self.server terminate];}
- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))decisionHandler {
 if(action.shouldPerformDownload){decisionHandler(WKNavigationActionPolicyDownload);return;}
 NSURL *url=action.request.URL;if(url.host&&![url.host isEqualToString:@"127.0.0.1"]){[NSWorkspace.sharedWorkspace openURL:url];decisionHandler(WKNavigationActionPolicyCancel);return;}decisionHandler(WKNavigationActionPolicyAllow);
}
- (void)webView:(WKWebView *)webView navigationAction:(WKNavigationAction *)action didBecomeDownload:(WKDownload *)download {download.delegate=self;}
- (void)webView:(WKWebView *)webView navigationResponse:(WKNavigationResponse *)response didBecomeDownload:(WKDownload *)download {download.delegate=self;}
- (void)download:(WKDownload *)download decideDestinationUsingResponse:(NSURLResponse *)response suggestedFilename:(NSString *)filename completionHandler:(void (^)(NSURL *))completionHandler {
 NSSavePanel *panel=[NSSavePanel savePanel];panel.nameFieldStringValue=filename;panel.canCreateDirectories=YES;[panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse response){completionHandler(response==NSModalResponseOK?panel.URL:nil);}];
}
- (void)download:(WKDownload *)download didFailWithError:(NSError *)error resumeData:(NSData *)data {[self fail:error.localizedDescription];}
@end
int main(int argc,const char **argv){@autoreleasepool{NSApplication *app=NSApplication.sharedApplication;Studio *delegate=[Studio new];app.delegate=delegate;[app setActivationPolicy:NSApplicationActivationPolicyRegular];[app run];}return 0;}
