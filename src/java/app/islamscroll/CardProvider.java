package app.islamscroll;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/** Lets the app that the user shares to read the share cards, and the installer read a new version. Nothing else. */
public class CardProvider extends ContentProvider {
    static final String AUTHORITY = "app.islamscroll.cards";

    static File dir(android.content.Context c) {
        File d = new File(c.getCacheDir(), "cards");
        d.mkdirs();
        return d;
    }

    private File file(Uri u) throws FileNotFoundException {
        String n = u.getLastPathSegment();
        if (isUpdate(u)) {
            if (!Update.named(n)) throw new FileNotFoundException();
            return new File(Update.dir(getContext()), n);
        }
        if (n == null || !n.matches("islam-scroll-[0-9]+-[0-9]+\\.jpg")) throw new FileNotFoundException();
        return new File(dir(getContext()), n);
    }

    private static boolean isUpdate(Uri u) { return u.getPathSegments().size() == 2 && "update".equals(u.getPathSegments().get(0)); }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return isUpdate(u) ? "application/vnd.android.package-archive" : "image/jpeg"; }

    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Cursor query(Uri u, String[] cols, String s, String[] a, String o) {
        if (cols == null) cols = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor c = new MatrixCursor(cols, 1);
        try {
            File f = file(u);
            Object[] row = new Object[cols.length];
            for (int i = 0; i < cols.length; i++)
                row[i] = OpenableColumns.DISPLAY_NAME.equals(cols[i]) ? f.getName() : OpenableColumns.SIZE.equals(cols[i]) ? (Object) f.length() : null;
            c.addRow(row);
        } catch (FileNotFoundException e) {
            // an empty answer
        }
        return c;
    }

    @Override public Uri insert(Uri u, ContentValues v) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri u, String s, String[] a) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException(); }
}
