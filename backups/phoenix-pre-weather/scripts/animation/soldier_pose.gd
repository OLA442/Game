extends SkeletonModifier3D
## Procedural crouch, left-hand grip on the rifle, and foot planting.
## There is no crouch clip in the Mixamo pack, so the crouch is a real bone pose.

var crouch := 0.0
var hand_target: Node3D
var feet := true

func _process_modification() -> void:
	var sk := get_skeleton()
	if sk == null:
		return
	if crouch > 0.02:
		_crouch_pose(sk, crouch)
	if hand_target and is_instance_valid(hand_target):
		_two_bone(sk, _bone(sk, "LeftArm"), _bone(sk, "LeftForeArm"), _bone(sk, "LeftHand"), hand_target.global_position, Vector3(0, -1, -0.4))
	if feet:
		_plant(sk, "Left")
		_plant(sk, "Right")

func _bone(sk: Skeleton3D, suffix: String) -> int:
	var a := sk.find_bone("mixamorig" + suffix)
	if a >= 0:
		return a
	return sk.find_bone("mixamorig_" + suffix)

func _crouch_pose(sk: Skeleton3D, amount: float) -> void:
	var hips := _bone(sk, "Hips")
	if hips >= 0:
		var pose := sk.get_bone_pose_position(hips)
		pose.y -= 0.32 * amount
		sk.set_bone_pose_position(hips, pose)
	var spine := _bone(sk, "Spine")
	if spine >= 0:
		var rest := sk.get_bone_pose_rotation(spine)
		sk.set_bone_pose_rotation(spine, rest * Quaternion(Vector3.RIGHT, 0.35 * amount))
	var spine2 := _bone(sk, "Spine2")
	if spine2 >= 0:
		var rest2 := sk.get_bone_pose_rotation(spine2)
		sk.set_bone_pose_rotation(spine2, rest2 * Quaternion(Vector3.RIGHT, 0.2 * amount))

func _plant(sk: Skeleton3D, side: String) -> void:
	var foot := _bone(sk, side + "Foot")
	if foot < 0:
		return
	var global_foot: Vector3 = sk.global_transform * sk.get_bone_global_pose(foot).origin
	var space := sk.get_world_3d().direct_space_state
	var query := PhysicsRayQueryParameters3D.create(global_foot + Vector3(0, 0.45, 0), global_foot + Vector3(0, -0.55, 0))
	query.collide_with_areas = false
	var hit := space.intersect_ray(query)
	if hit.is_empty():
		return
	var ground: Vector3 = hit.position
	ground.y += 0.04
	if absf(ground.y - global_foot.y) > 0.28:
		return
	_two_bone(sk, _bone(sk, side + "UpLeg"), _bone(sk, side + "Leg"), foot, ground, Vector3(0, 0.2, 1))

func _two_bone(sk: Skeleton3D, upper: int, lower: int, tip: int, target_global: Vector3, pole_local: Vector3) -> void:
	if upper < 0 or lower < 0 or tip < 0:
		return
	var a: Vector3 = sk.get_bone_global_pose(upper).origin
	var b: Vector3 = sk.get_bone_global_pose(lower).origin
	var c: Vector3 = sk.get_bone_global_pose(tip).origin
	var target: Vector3 = sk.global_transform.affine_inverse() * target_global
	var lab := a.distance_to(b)
	var lbc := b.distance_to(c)
	if lab < 0.001 or lbc < 0.001:
		return
	var dist := clampf(a.distance_to(target), 0.05, lab + lbc - 0.01)
	var cos_a := clampf((lab * lab + dist * dist - lbc * lbc) / (2.0 * lab * dist), -1.0, 1.0)
	var sin_a := sqrt(maxf(0.0, 1.0 - cos_a * cos_a))
	var to_target := (target - a) / dist
	var pole := (a + pole_local) - a
	var side := to_target.cross(pole)
	if side.length() < 0.001:
		side = to_target.cross(Vector3.UP)
	side = side.normalized()
	var bend := side.cross(to_target).normalized()
	var elbow_dir := (to_target * cos_a + bend * sin_a).normalized()
	var elbow := a + elbow_dir * lab
	_aim_bone(sk, upper, b - a, elbow - a)
	b = sk.get_bone_global_pose(lower).origin
	c = sk.get_bone_global_pose(tip).origin
	_aim_bone(sk, lower, c - b, target - b)

func _aim_bone(sk: Skeleton3D, bone: int, current: Vector3, want: Vector3) -> void:
	if current.length() < 0.001 or want.length() < 0.001:
		return
	var q := Quaternion(current.normalized(), want.normalized())
	var global := sk.get_bone_global_pose(bone)
	global.basis = Basis(q) * global.basis
	var parent := sk.get_bone_parent(bone)
	var parent_global := Transform3D.IDENTITY
	if parent >= 0:
		parent_global = sk.get_bone_global_pose(parent)
	var local := parent_global.affine_inverse() * global
	sk.set_bone_pose_rotation(bone, local.basis.get_rotation_quaternion())
