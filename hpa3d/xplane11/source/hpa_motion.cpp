// Animation bridge only: does not replace X-Plane aerodynamics or inject thrust.
#include "XPLMPlugin.h"
#include "XPLMDataAccess.h"
#include "XPLMProcessing.h"
#include <cmath>
#include <cstring>
static float phase=0,cadence=100;static int demo=0;
static XPLMDataRef phaseRef,cadenceRef,demoRef,propSpeed,paused;
static float getPhase(void*){return phase;}
static float getCadence(void*){return cadence;}
static void setCadence(void*,float v){cadence=fmaxf(0,fminf(120,v));}
static int getDemo(void*){return demo;}
static void setDemo(void*,int v){demo=v?1:0;}
static float tick(float dt,float,int,void*){
 if(paused&&XPLMGetDatai(paused))return -1;
 float omega=0;if(propSpeed)XPLMGetDatavf(propSpeed,&omega,0,1);
 const float rpm=demo?cadence:omega*60.f/(6.283185307f*2.3f);
 phase=fmodf(phase+fmaxf(0,dt)*rpm*6.f,3600.f);return -1;
}
PLUGIN_API int XPluginStart(char* name,char* sig,char* desc){
 strcpy(name,"HPA24 Motion");strcpy(sig,"hpa24.concept.motion");strcpy(desc,"Rev C pedal and shaft animation; requires separately configured HPA24 aircraft.");
 phaseRef=XPLMRegisterDataAccessor("hpa24/crank_deg",xplmType_Float,0,nullptr,nullptr,getPhase,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr);
 cadenceRef=XPLMRegisterDataAccessor("hpa24/cadence_rpm",xplmType_Float,1,nullptr,nullptr,getCadence,setCadence,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr);
 demoRef=XPLMRegisterDataAccessor("hpa24/demo_motion",xplmType_Int,1,getDemo,setDemo,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr,nullptr);
 propSpeed=XPLMFindDataRef("sim/flightmodel2/engines/prop_rotation_speed_rad_sec");paused=XPLMFindDataRef("sim/time/paused");return 1;
}
PLUGIN_API void XPluginStop(){XPLMUnregisterDataAccessor(phaseRef);XPLMUnregisterDataAccessor(cadenceRef);XPLMUnregisterDataAccessor(demoRef);}
PLUGIN_API int XPluginEnable(){XPLMRegisterFlightLoopCallback(tick,-1,nullptr);return 1;}
PLUGIN_API void XPluginDisable(){XPLMUnregisterFlightLoopCallback(tick,nullptr);}
PLUGIN_API void XPluginReceiveMessage(XPLMPluginID,int,void*){}
