"""Rev L2: rounded elliptical tip over final 0.5 m, planar and without winglets."""
from math import sqrt, pi
SPAN=24.0
TIP_START=11.5
TIP_END=12.0
C0=1-TIP_START/30
L=TIP_END-TIP_START
K=L/30
def chord(y):
    y=abs(y)
    if y<=TIP_START:return max(0.,1-y/30)
    u=min(1.,(y-TIP_START)/L)
    return max(0.,(C0-K*u)*sqrt(max(0.,1-u*u)))
# Analytical area and c² integrals of (C0-Ku)*sqrt(1-u²).
AREA=2*(TIP_START*(1+C0)/2+L*(C0*pi/4-K/3))
MAC=2/AREA*(TIP_START*(1+C0+C0*C0)/3+L*(2*C0*C0/3-C0*K/2+2*K*K/15))
