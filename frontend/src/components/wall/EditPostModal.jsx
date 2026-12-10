import { useDispatch } from "react-redux";
import Modal from "../ui/Modal";
import TextInput from "../form/TextInput";
import TextArea from "../form/TextArea";
import { updatePost } from "../../store/wallSlice";
import { useToast } from "../../context/ToastContext";
import { useForm } from "../../hooks/useForm";
import { validatePost } from "../../utils/validators";

export default function EditPostModal({ post, onClose }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const form = useForm({
    initialValues: { title: post ? post.title : "", body: post ? post.body : "" },
    validate: validatePost,
    onSubmit: async values => {
      try {
        await dispatch(updatePost({ id: post.id, changes: { title: values.title.trim(), body: values.body.trim() } })).unwrap();
        toast("Post updated");
        onClose();
      } catch (message) {
        toast(message, "error");
      }
    }
  });

  return (
    <Modal open={!!post} onClose={onClose} title="Edit your take" width={520}>
      <form onSubmit={form.handleSubmit} noValidate>
        <TextInput form={form} name="title" label="Headline" required maxLength={80} counter />
        <TextArea form={form} name="body" label="Your take" required maxLength={280} />
        <div className="modal-buttons">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={form.submitting}>
            {form.submitting ? <><span className="spinner" /> Saving</> : "Save changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
