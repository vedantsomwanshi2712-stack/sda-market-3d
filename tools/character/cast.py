"""Who is in the crowd. Bodies are from the Microsoft Rocketbox library; nobody real is a reference for anyone here.

`body` and `head` name the Rocketbox figures. `top` and `bottom` say whether that garment keeps its own colour (None) or is dyed.
Dyes are for the top, the bottom and the extras (bag, helmet, scarf).
"""
FAIR, WHEAT, TAN, BROWN, DEEP = (206, 160, 126), (190, 141, 105), (172, 122, 87), (150, 102, 70), (124, 82, 56)
JEANS, DARK, CREAM = ['#5b7391', '#33415c', '#22262e', '#7f93a8'], ['#2a2c33', '#3b3a3a', '#4a4437', '#2b3345'], ['#efeadf', '#e9e2d2']

# Where a rider's joints go, in metres from the middle of the vehicle on the ground: x out to the side, y up, z forward.
RIDES = {
    'scooter': dict(hips=(0, 0.875, -0.23), lean=0.22, hand=(0.30, 1.055, 0.205), foot=(0.12, 0.30, 0.20), knee=0.22),
    'bike': dict(hips=(0, 0.915, -0.18), lean=0.34, hand=(0.31, 1.075, 0.21), foot=(0.24, 0.33, 0.02), knee=0.42),
    'pillion': dict(hips=(0, 0.955, -0.52), lean=0.12, hand=(0.16, 0.98, -0.24), foot=(0.23, 0.40, -0.30), knee=0.40, palm=-0.9, wrist=-0.1),
    'auto': dict(hips=(0, 0.79, 0.24), lean=0.16, hand=(0.27, 1.045, 0.58), foot=(0.16, 0.36, 0.68), knee=0.3),
    'fare': dict(hips=(0, 0.80, -0.62), lean=-0.12, hand=(0.13, 0.94, -0.28), foot=(0.12, 0.36, -0.14), knee=0.12, palm=-0.9, wrist=0.1),
}


def person(sex, height, skin, body, head=None, dyes=(), dye=('top', 'bottom'), moves=(), rides=(), **more):
    return dict(sex=sex, height=height, skin=skin, body=body, head=head or body, dyes=[list(d) for d in dyes], dye=dye, moves=dict(moves), rides=list(rides), **more)


CAST = {
    # ---------- men ----------
    'student-tee': person('male', 1.74, WHEAT, 'Male_Adult_09', 'Male_Adult_01', [['#d9d4c8', '#5b7391', '#2a3550'], ['#30343c', '#7f93a8', '#6b2e2a'], ['#8d2f34', '#33415c', '#20242b'], ['#50705c', '#33415c', '#5a4a36']], gear=['backpack'], patch=[((0.42, 0.53, 0.60, 0.67), (0, 0.15)), ((0.075, 0.62, 0.135, 0.82), (0.075, 0))], rides=['fare'],
                          moves={'walk': 'm_walk_neutral_01', 'idle': 'm_idle_neutral_02'}),
    'student-check': person('male', 1.71, TAN, 'Delivery_Male_01', 'Male_Adult_10', [['#b8433f', '#5b7391', '#222222'], ['#7d93b8', '#33415c', '#222222'], ['#93a07a', '#5b7391', '#222222']], bare=False, gear=['glasses'], rides=['pillion', 'fare'],
                            moves={'walk': 'm_walk_cool_01', 'idle': 'm_idle_neutral_03', 'sit': 'm_sit_chair_idle_relaxed_01'}),
    'student-hoodie': person('male', 1.73, TAN, 'Male_Adult_17', None, dye=(), erase=[(0.515, 0.495, 0.565, 0.520)], moves={'walk': 'm_walk_stroll_01', 'idle': 'm_idle_neutral_04'}),
    'polo': person('male', 1.70, BROWN, 'Male_Adult_11', 'Business_Male_03', [['#2f4a6d', '#4a4437', '#222222'], ['#e4e0d6', '#2b3345', '#222222'], ['#7a2f3a', '#3b3a3a', '#222222'], ['#3f6b5a', '#2a2c33', '#222222']], rides=['fare'],
                   moves={'walk': 'm_walk_neutral_02', 'idle': 'm_idle_neutral_05'}),
    'sweater': person('male', 1.72, WHEAT, 'Male_Adult_02', None, bare=False, dyes=[['#c9b592', '#4a4437', '#222222'], ['#5a2f34', '#2b3345', '#222222'], ['#4c5a43', '#2a2c33', '#222222'], ['#38486a', '#3b3a3a', '#222222']], gear=['glasses'],
                      moves={'walk': 'm_walk_stroll_02', 'idle': 'm_idle_neutral_06'}),
    'office': person('male', 1.73, WHEAT, 'Business_Male_06', None, bare=False, dyes=[['#ece8dd', '#2a2c33', '#222222'], ['#b9cbe0', '#2b3345', '#222222'], ['#5a6b86', '#2a2c33', '#222222'], ['#c9a9a0', '#33353c', '#222222']],
                     moves={'walk': 'm_walk_fast_01', 'idle': 'm_idle_neutral_07'}),
    'kurta': person('male', 1.69, TAN, 'Male_Adult_15', None, bare=False, dyes=[['#ece6d6', '#efeadf', '#222222'], ['#8fa7b8', '#efeadf', '#222222'], ['#a98a5f', '#efeadf', '#222222']], moves={'walk': 'm_walk_slow_01', 'idle': 'm_idle_neutral_08'}),
    'uncle': person('male', 1.66, BROWN, 'Male_Adult_14', 'Male_Adult_05', bare=False, hair=0.85, dyes=[['#c7b79a', '#4a4437', '#222222'], ['#9fb3c0', '#3b3a3a', '#222222'], ['#b9b4c6', '#2b3345', '#222222']], gear=['glasses'], moves={'walk': 'm_walk_slow_02', 'idle': 'm_idle_waiting_01'}),
    'auto-driver': person('male', 1.67, DEEP, 'Male_Adult_08', 'Police_Male_01', bare_head=1, dyes=[['#a89468', '#4a4437', '#222222'], ['#8c8f94', '#3b3a3a', '#222222'], ['#a89468', '#2b3345', '#222222']], rides=['auto'], moves={'walk': 'm_walk_neutral_03', 'idle': 'm_idle_neutral_09'}),
    'guard': person('male', 1.72, BROWN, 'Security_Male_01', None, dye=(), moves={'walk': 'm_walk_neutral_01', 'idle': 'm_idle_look_around_01'}),
    'rider': person('male', 1.72, BROWN, 'Male_Adult_12', None, [['#ffffff', '#ffffff', '#e8e4da'], ['#ffffff', '#ffffff', '#1d1f24'], ['#ffffff', '#ffffff', '#24272d'], ['#ffffff', '#ffffff', '#8e2024']], dye=(), use=('ride',), gear=['fullhelmet'], rides=['scooter', 'bike']),
    'courier': person('male', 1.70, BROWN, 'Male_Adult_06', 'Male_Adult_04', [['#c8322e', '#33415c', '#e6e2d8'], ['#e07a22', '#33415c', '#1f2126'], ['#2f7a52', '#22262e', '#6a6e74']], use=('ride',), gear=['helmet'], rides=['scooter', 'bike']),
    # ---------- women ----------
    'kurti': person('female', 1.60, WHEAT, 'Female_Adult_17', 'Female_Adult_03', [['#b8433f', '#e9e2d2', '#e0b060'], ['#2f6f77', '#e9e2d2', '#e6dcc4'], ['#d39a2f', '#7a2f3a', '#7a2f3a'], ['#5a4b86', '#2a2c33', '#c9b7dd']], hem=0.27, print='buti', moves={'walk': 'f_walk_neutral_01', 'idle': 'f_idle_neutral_02'}),
    'salwar': person('female', 1.58, TAN, 'Female_Adult_01', 'Sports_Female_02', sleeve=(0.035, 0.207), hem=0.25, dyes=[['#8a3560', '#e3c9a0', '#d9a0b8'], ['#33708a', '#ece6d6', '#ece6d6'], ['#6f8a3e', '#e8dcb8', '#e2c04a']], print='leaf', dupatta=1, moves={'walk': 'f_walk_neutral_03', 'idle': 'f_idle_neutral_05'}),
    'girl-tee': person('female', 1.62, FAIR, 'Female_Adult_17', 'Business_Female_04', [['#e7e2d6', '#5b7391', '#8a6a4a'], ['#23262d', '#7f93a8', '#b9a88a'], ['#c98a9a', '#33415c', '#2b3040'], ['#6e8f8a', '#22262e', '#7a2f3a']], gear=['backpack'], rides=['fare'], moves={'walk': 'f_walk_neutral_02', 'idle': 'f_idle_neutral_03'}),
    'girl-shirt': person('female', 1.64, WHEAT, 'Female_Adult_01', 'Female_Adult_05', sleeve=(0.035, 0.207), dyes=[['#d8b64a', '#33415c', '#222222'], ['#3b5f8a', '#22262e', '#222222'], ['#a8564a', '#7f93a8', '#222222'], ['#e4ded0', '#5b7391', '#222222']], gear=['glasses'], rides=['pillion', 'fare'], moves={'walk': 'f_walk_stroll_01', 'idle': 'f_idle_neutral_04'}),
    'girl-cardigan': person('female', 1.63, WHEAT, 'Female_Adult_09', None, dye=(), moves={'walk': 'f_walk_stroll_02', 'idle': 'f_idle_neutral_06'}),
    'office-woman': person('female', 1.61, TAN, 'Business_Female_01', None, dye=(), moves={'walk': 'f_walk_self-assured', 'idle': 'f_idle_neutral_07'}),
    'aunty': person('female', 1.56, BROWN, 'Female_Adult_17', 'Female_Adult_02', hem=0.24, dyes=[['#7c3f63', '#d8cdb8', '#e6d9c0'], ['#4a7a6a', '#ece6d6', '#d8b0a0'], ['#a8622f', '#e8dcb8', '#f0e2c0']], print='buti', dupatta=1, gear=['glasses'], moves={'walk': 'f_walk_slow_01', 'idle': 'f_idle_neutral_08'}),
    'hijab': person('female', 1.59, WHEAT, 'Female_Adult_06', None, dye=(), bare=False, moves={'walk': 'f_walk_neutral_04', 'idle': 'f_idle_neutral_09'}),
    'girl-rider': person('female', 1.62, WHEAT, 'Female_Adult_14', None, [['#7a8fb0', '#22262e', '#d8d4ca'], ['#c4666a', '#33415c', '#24272d']], use=('ride',), gear=['helmet'], rides=['scooter']),
}
